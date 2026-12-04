import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-purple-500/30 bg-purple-950/40 px-4 py-2 text-xs font-medium text-purple-100 transition hover:border-purple-400/50 hover:bg-purple-900/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 whitespace-nowrap"
      >
        <Download className="h-4 w-4 text-purple-300" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-purple-500/30 bg-purple-950/40 px-4 py-2 text-xs font-medium text-purple-100 transition hover:border-purple-400/50 hover:bg-purple-900/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 whitespace-nowrap"
        >
          <Download className="h-4 w-4 text-purple-300" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-purple-500/30 bg-[#0D0917] p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-white">
                  Install ZENTRO AI
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 hover:bg-purple-500/15 hover:text-white"
                  aria-label="Close instructions"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                1. Tap the <strong className="text-white">Share</strong> button in your Safari toolbar.
                <br />
                2. Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-xl bg-purple-600 py-2.5 text-sm font-medium text-white transition hover:bg-purple-500"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="mx-auto mb-2 flex w-fit items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-950/70 px-3.5 py-2 text-xs font-medium text-amber-200 backdrop-blur-md"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-300" />
      <span>You are offline. Reconnect to send new messages.</span>
    </div>
  );
};
