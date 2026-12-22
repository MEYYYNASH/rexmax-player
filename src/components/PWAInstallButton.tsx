import React, {useState} from 'react';
import {Download, Share, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({variant = 'compact'}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={() => void install()}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-transform active:scale-[0.98] whitespace-nowrap"
          style={{
            backgroundColor: 'var(--rm-accent)',
            color: 'var(--rm-accent-contrast)',
          }}
        >
          <Download className="h-4 w-4 shrink-0" />
          Install REX MAX App
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void install()}
        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-transform active:scale-[0.97] whitespace-nowrap shrink-0"
        style={{
          backgroundColor: 'var(--rm-accent)',
          color: 'var(--rm-accent-contrast)',
        }}
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'card'
              ? 'w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold border transition-colors whitespace-nowrap'
              : 'min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0'
          }
          style={{
            borderColor: 'var(--rm-border)',
            backgroundColor: 'var(--rm-surface-2)',
            color: 'var(--rm-text)',
          }}
        >
          <Share className="h-3.5 w-3.5 shrink-0" style={{color: 'var(--rm-accent)'}} />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-4">
            <div
              className="w-full max-w-sm rounded-3xl p-6 border shadow-2xl animate-rm-enter"
              style={{
                backgroundColor: 'var(--rm-surface)',
                borderColor: 'var(--rm-border)',
                color: 'var(--rm-text)',
              }}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">Install REX MAX</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
                  style={{color: 'var(--rm-text-muted)'}}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-3 space-y-2.5 text-sm" style={{color: 'var(--rm-text-muted)'}}>
                <li>1. Tap the Safari Share icon in the browser bar.</li>
                <li>2. Scroll down and select Add to Home Screen.</li>
                <li>3. Tap Add to launch REX MAX full-screen.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--rm-accent)',
                  color: 'var(--rm-accent-contrast)',
                }}
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
