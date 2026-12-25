// A stand-in for AI Wallet, so the previews hold a real conversation without an AI account. The SDK finds
// `window.aiwallet` exactly as it finds the extension, and every answer comes from the script below, streamed
// in small pieces like a real model. A scene whose system prompt says [fail] gets an error, to show the error state.

type Locale = 'en' | 'ar';

const ANSWERS: Record<Locale, string> = {
  en: [
    'Here are three quiet novels for tonight:',
    '',
    '1. **Piranesi** by Susanna Clarke, a calm, strange house of tides',
    '2. *Gilead* by Marilynne Robinson, a letter from father to son',
    '3. *A Gentleman in Moscow* by Amor Towles, warm and witty',
    '',
    '| Title | Pages | Price |',
    '|:--|--:|--:|',
    '| Piranesi | 272 | $14.99 |',
    '| Gilead | 247 | $12.50 |',
    '',
    'Want me to put **Piranesi** aside for you?',
  ].join('\n'),
  ar: [
    'إليك ثلاث روايات هادئة لهذه الليلة:',
    '',
    '1. **بيرانيزي** لسوزانا كلارك، بيت هادئ وغريب',
    '2. *جلعاد* لمارلين روبنسون، رسالة من أب إلى ابنه',
    '3. *رجل نبيل في موسكو* لأمور تاولز، دافئة وذكية',
    '',
    'هل أحجز لك **بيرانيزي**؟',
  ].join('\n'),
};

interface ChatMessage {
  role: string;
  content: unknown;
}

function textOf(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }
  return Array.isArray(content) ? content.map((part) => (part as { text?: string }).text ?? '').join(' ') : '';
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function installWallet() {
  const wallet = {
    isAIWallet: true,
    host: 'extension',
    onLink: () => () => undefined,
    request: async (method: string, params: { messages?: ChatMessage[] } | undefined, onEvent?: (e: unknown) => void) => {
      if (method === 'status') {
        return { connected: true, providerName: 'Your AI', model: 'preview' };
      }
      if (method !== 'chat') {
        return {};
      }
      const messages = params?.messages ?? [];
      const system = messages.filter((m) => m.role === 'system').map((m) => textOf(m.content)).join(' ');
      onEvent?.({ kind: 'start', providerName: 'Your AI', model: 'preview' });
      await wait(250);
      if (system.includes('[fail]')) {
        throw new Error('The preview shows the error state here.');
      }
      const answer = system.includes('[ar]') ? ANSWERS.ar : ANSWERS.en;
      const words = answer.split(/(?<=\s)/);
      for (let i = 0; i < words.length; i += 6) {
        onEvent?.({ kind: 'text', delta: words.slice(i, i + 6).join('') });
        await wait(30);
      }
      return { message: { role: 'assistant', content: answer }, finishReason: 'stop', model: 'preview' };
    },
  };
  Object.assign(window, { aiwallet: wallet });
}

// The SDK keeps a conversation for the visit in sessionStorage. The previews start fresh each time they mount.
export function forgetConversations() {
  try {
    sessionStorage.clear();
  } catch {
    // A sandboxed frame may refuse storage; the previews still work.
  }
}
