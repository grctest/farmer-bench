import { Button } from '@/components/ui/button';
import { markOnboardingSeen, ONBOARDING_CARD } from '@/game/onboarding';
import { useFocusTrap } from '@/hooks/use-focus-trap';

// @lat: [[operator-dashboard#Web client#Components#Onboarding dialog]]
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
  if (!open) return null;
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
        aria-labelledby="onboarding-heading"
        className="fb-rise w-full max-w-md rounded-xl border bg-background p-5 shadow-xl"
      >
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          {farmName}
        </p>
        <h2 id="onboarding-heading" className="mt-1 text-xl font-semibold">
          {ONBOARDING_CARD.title}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {ONBOARDING_CARD.body}
        </p>
        <ul className="mt-3 space-y-1 text-sm">
          {ONBOARDING_CARD.bullets.map((bullet) => (
            <li key={bullet} className="flex gap-2">
              <span aria-hidden="true" className="text-primary">
                ▸
              </span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex items-center justify-between gap-2">
          <Button size="sm" variant="outline" onClick={finish}>
            Skip
          </Button>
          <Button size="sm" onClick={finish}>
            Start farming
          </Button>
        </div>
      </div>
    </div>
  );
}
