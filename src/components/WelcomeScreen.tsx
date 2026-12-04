import React from 'react';
import { ZentroLogo } from './ZentroLogo';

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
}

const STARTER_PROMPTS = [
  {
    label: 'Explain Simply',
    text: 'Explain how quantum computing works in simple terms.',
  },
  {
    label: 'Roman Urdu',
    text: 'Mujhe daily productivity improve karne ke 5 practical tips do.',
  },
  {
    label: 'Coding Help',
    text: 'Write a clean React custom hook for debouncing a search input.',
  },
  {
    label: 'اردو',
    text: 'مصنوعی ذہانت مستقبل کی نوکریوں کو کیسے بدل رہی ہے؟ مختصر اور آسان الفاظ میں بتائیں۔',
  },
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onSelectPrompt }) => {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
      <div className="mb-5 animate-zentro-glow">
        <ZentroLogo size="lg" showText={false} />
      </div>

      <h1
        className="font-display max-w-xl bg-gradient-to-b from-white via-purple-100 to-purple-300 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl"
        style={{ textWrap: 'balance' }}
      >
        Welcome to ZENTRO AI
      </h1>

      <p className="mt-2.5 text-sm font-medium text-purple-200/85 sm:text-base">
        Your intelligence. Your world.
      </p>

      <div className="mt-3 flex items-center gap-2 text-xs text-zinc-400">
        <span>English</span>
        <span aria-hidden="true">·</span>
        <span>اردو</span>
        <span aria-hidden="true">·</span>
        <span>Roman Urdu</span>
      </div>

      <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
        {STARTER_PROMPTS.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onSelectPrompt(item.text)}
            className="group flex min-h-[76px] flex-col items-start justify-center gap-1.5 rounded-2xl border border-purple-500/20 bg-[#0D0917]/85 p-4 text-left transition duration-200 hover:border-purple-400/50 hover:bg-[#140E24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 active:scale-[0.98]"
          >
            <span className="text-xs font-semibold text-purple-300">
              {item.label}
            </span>
            <span
              dir="auto"
              className="line-clamp-2 text-sm text-zinc-300 transition group-hover:text-white"
            >
              {item.text}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
