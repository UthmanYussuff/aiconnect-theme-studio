// The live previews: the real AI Connect modules, each under its own client and provider, answered by the stand-in
// wallet. A chat card mid-conversation, the popup on a phone, the search bar and the error state.

import { useEffect, useRef } from 'react';
import { AiConnect } from '@tensorpass/aiconnect';
import { AiChatInline, AiChatPopup, AiConnectProvider, AiSearch } from '@tensorpass/aiconnect-react';
import type { AiModuleHandle } from '@tensorpass/aiconnect-react';
import type { Mode } from './tokens.ts';
import { Icon } from './icons.tsx';
import type { IconName } from './icons.tsx';

export type Lang = 'en' | 'ar';

const QUESTION: Record<Lang, string> = {
  en: 'Something calm to read tonight?',
  ar: 'ما الذي أقرأه الليلة؟',
};

const SUGGESTIONS: Record<Lang, string[]> = {
  en: ['A calm book for tonight', 'Something funny', 'Under 300 pages'],
  ar: ['كتاب هادئ لليلة', 'شيء مضحك', 'أقل من 300 صفحة'],
};

const SYSTEM = 'You recommend books from this shop.';

// A module that asks its question once it has mounted, like a visitor would.
function useAsk(lang: Lang, delay: number) {
  const ref = useRef<AiModuleHandle>(null);
  useEffect(() => {
    const timer = setTimeout(() => ref.current?.ask(QUESTION[lang]), delay);
    return () => clearTimeout(timer);
  }, [lang, delay]);
  return ref;
}

function Scene({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  // One client per scene keeps each conversation its own.
  const client = useRef<AiConnect | null>(null);
  client.current ??= new AiConnect();
  return <AiConnectProvider client={client.current} locale={lang}>{children}</AiConnectProvider>;
}

function ChatScene({ lang }: { lang: Lang }) {
  const ref = useAsk(lang, 400);
  return (
    <Scene lang={lang}>
      <AiChatInline ref={ref} system={`${SYSTEM} [chat] [${lang}]`} suggestions={SUGGESTIONS[lang]} />
    </Scene>
  );
}

function PopupScene({ lang }: { lang: Lang }) {
  const ref = useAsk(lang, 700);
  return (
    <Scene lang={lang}>
      <AiChatPopup ref={ref} system={`${SYSTEM} [popup] [${lang}]`} />
    </Scene>
  );
}

function SearchScene({ lang }: { lang: Lang }) {
  const ref = useAsk(lang, 1000);
  return (
    <Scene lang={lang}>
      <AiSearch ref={ref} system={`${SYSTEM} [search] [${lang}]`} suggestions={SUGGESTIONS[lang]} />
    </Scene>
  );
}

function ErrorScene({ lang }: { lang: Lang }) {
  const ref = useAsk(lang, 1300);
  return (
    <Scene lang={lang}>
      <AiChatInline ref={ref} system={`${SYSTEM} [fail] [${lang}]`} />
    </Scene>
  );
}

export type SceneId = 'all' | 'chat' | 'popup' | 'search' | 'error';

interface FrameProps {
  mode: Mode;
  lang: Lang;
  label: string;
  icon: IconName;
  className: string;
  children: React.ReactNode;
}

// A frame that sets the theme and the reading direction for what it holds, the way a site's page would.
function Frame({ mode, lang, label, icon, className, children }: FrameProps) {
  return (
    <figure className={`frame ${className}`}>
      <figcaption><Icon name={icon} size={15} />{label}</figcaption>
      <div className="pv" data-aic-theme={mode} dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang}>{children}</div>
    </figure>
  );
}

// Every scene stays mounted, so switching the view keeps each conversation; the canvas shows the chosen ones.
export function Previews({ mode, lang, run, scene }: { mode: Mode; lang: Lang; run: number; scene: SceneId }) {
  const key = `${lang}-${run}`;
  return (
    <div className="previews" data-scene={scene}>
      <Frame mode={mode} lang={lang} label="Chat on a page" icon="chat" className="chat">
        <ChatScene key={key} lang={lang} />
      </Frame>
      <Frame mode={mode} lang={lang} label="Popup on a phone" icon="phone" className="phone">
        <PopupScene key={key} lang={lang} />
      </Frame>
      <Frame mode={mode} lang={lang} label="Search bar" icon="search" className="search">
        <SearchScene key={key} lang={lang} />
      </Frame>
      <Frame mode={mode} lang={lang} label="Error state" icon="alert" className="error">
        <ErrorScene key={key} lang={lang} />
      </Frame>
    </div>
  );
}
