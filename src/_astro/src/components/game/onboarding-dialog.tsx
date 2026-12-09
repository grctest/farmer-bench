import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { markOnboardingSeen, ONBOARDING_STEPS } from '@/game/onboarding';
import { useFocusTrap } from '@/hooks/use-focus-trap';

export function OnboardingDialog({
  open,
  sessionId,
  farmName,
  onClose,
}: {
  open: boolean;
  sessionId: string;
  farmName: string;
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open);
  const [step, setStep] = useState(0);
  if (!open) return null;
  const current = ONBOARDING_STEPS[step] ?? ONBOARDING_STEPS[0];
  if (current === undefined) return null;
  const last = step === ONBOARDING_STEPS.length - 1;
  const finish = (): void => {
    markOnboardingSeen(sessionId);
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Welcome to your farm"
        className="w-full max-w-lg rounded-xl border bg-background p-5 shadow-xl"
      >
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          {farmName} · {step + 1} of {ONBOARDING_STEPS.length}
        </p>
        <h2 className="mt-1 text-xl font-semibold">{current.title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{current.body}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button size="sm" variant="outline" onClick={finish}>
            Skip
          </Button>
          <div className="flex gap-2">
            {step === 0 ? null : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setStep((value) => value - 1)}
              >
                Back
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => {
                if (last) finish();
                else setStep((value) => value + 1);
              }}
            >
              {last ? 'Start farming' : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
