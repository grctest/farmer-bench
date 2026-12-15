import type { LucideIcon } from 'lucide-react';
import { PawPrint, Sprout, Store, Tractor, Users, Wrench } from 'lucide-react';
import type { ComponentProps } from 'react';
import { ActionWizard } from '@/components/common/game-flows';

// @lat: [[operator-dashboard#Web client#Components#Chore Wizard Frame]]
type ActionWizardProps = ComponentProps<typeof ActionWizard>;

function iconFor(title: string): LucideIcon {
  if (/contractor|machine|equipment/i.test(title)) return Tractor;
  if (/animal|herd|pest|manure/i.test(title)) return PawPrint;
  if (/grain|haul|sale|lease|insurance|program|processing/i.test(title)) {
    return Store;
  }
  if (/worker|task|crew/i.test(title)) return Users;
  if (/crop|irrigation|field|season/i.test(title)) return Sprout;
  return Wrench;
}

/**
 * Shared frame for the guided chooser wizards that prepare a tool call. It
 * adds the same header, honesty chips and next-step note to every flow; the
 * wizard keeps its own steps, estimates and preview.
 */
export function ChoreWizard({
  title,
  subtitle,
  icon,
  roundsLeft,
  nextNote,
  ...props
}: Omit<ActionWizardProps, 'title'> & {
  readonly title: string;
  readonly subtitle?: string;
  readonly icon?: LucideIcon;
  readonly roundsLeft?: number;
  readonly nextNote?: string;
}) {
  const Icon = icon ?? iconFor(title);
  return (
    <div className="space-y-2">
      <header className="flex items-start gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground">
            {subtitle ??
              'A few quick choices; the full form opens next with exact costs.'}
          </p>
          <div className="mt-1 flex flex-wrap gap-1 text-[10px] uppercase tracking-wide">
            <span className="rounded border px-1.5 py-0.5 text-muted-foreground">
              Guided setup
            </span>
            <span className="rounded border px-1.5 py-0.5 text-muted-foreground">
              Nothing is committed here
            </span>
            <span className="rounded border px-1.5 py-0.5 text-muted-foreground">
              {props.steps.length} steps
            </span>
            {roundsLeft === undefined ? null : (
              <span className="rounded border px-1.5 py-0.5 text-muted-foreground">
                Uses 1 round when you submit · {roundsLeft} left
              </span>
            )}
          </div>
        </div>
      </header>
      <ActionWizard {...props} ariaLabel={title} />
      <p className="text-[11px] text-muted-foreground">
        {nextNote ??
          'Next: the full form opens with exact costs, a preview, and a receipt.'}
      </p>
    </div>
  );
}
