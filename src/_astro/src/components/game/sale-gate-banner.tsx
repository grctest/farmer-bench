import { Clock, type ClockKind } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type {
  SaleGateBlockId,
  SaleGateStatus,
  SaleGateView,
} from '@/game/herd-plan';
import { toolLabel } from '@/game/tool-labels';
import type { GameActionView } from '@/game/types';

// @lat: [[web-client#Web client#Components#Sale gate banner]]
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

/** Gate checks that are a countdown clock, with the clock they render. */
const CLOCK_KIND: Partial<Record<SaleGateBlockId, ClockKind>> = {
  withdrawal: 'withdrawal',
  'milk-hold': 'withdrawal',
  phi: 'phi',
};

const STATUS_LABEL: Record<SaleGateStatus, string> = {
  blocked: 'Blocked',
  open: 'Clear',
  warn: 'Check',
  'not-published': 'Not checked',
};

const STATUS_VARIANT: Record<
  SaleGateStatus,
  'destructive' | 'secondary' | 'outline'
> = {
  blocked: 'destructive',
  open: 'secondary',
  warn: 'outline',
  'not-published': 'outline',
};

/**
 * One ordered sale gate shared by every sale family (livestock, milk, flower,
 * grain, cull). Purpose: a blocked sale always names the check that refused it
 * and, when the catalogue carries one, the remedy action instead of looking
 * like a bug. Owner: this file. Sync: the gate view is built per family in
 * `herd-plan.ts`, `dairy-plan.ts`, `flower-plan.ts` and `sale-estimate.ts` from
 * published observation fields only.
 */
export function SaleGateBanner({
  gate,
  actions = [],
  onOpenAction,
  title = 'Sale gate',
}: {
  gate: SaleGateView;
  actions?: readonly GameActionView[];
  onOpenAction?: (id: string, prefill?: Record<string, unknown>) => void;
  title?: string;
}) {
  const parseRemedy = (
    remedy: string | undefined,
  ): { tool: string; actionToken?: string } | undefined => {
    if (remedy === undefined) return undefined;
    const parts = remedy.trim().split(/\s+/);
    const tool = parts[0];
    if (tool === undefined || tool.length === 0) return undefined;
    const token = parts.find((part) => part.startsWith('action:'));
    const actionToken = token?.slice('action:'.length);
    return { tool, ...(actionToken === undefined ? {} : { actionToken }) };
  };
  const remedyAction = (
    remedy: string | undefined,
  ): GameActionView | undefined => {
    const parsed = parseRemedy(remedy);
    if (parsed === undefined) return undefined;
    // Match the specific verb encoded in the remedy, not merely the first
    // available action on the same tool (which could be "Feed a herd"). An
    // unavailable match is still returned so the caller can show it disabled.
    return actions.find(
      (entry) =>
        entry.toolName === parsed.tool &&
        (parsed.actionToken === undefined ||
          entry.fixedArgs?.action === parsed.actionToken),
    );
  };
  const remedyText = (remedy: string | undefined): string => {
    const parsed = parseRemedy(remedy);
    if (parsed === undefined) return '';
    const verb = parsed.actionToken?.replace(/_/g, ' ') ?? '';
    return `${toolLabel(parsed.tool)}${verb.length > 0 ? ` — ${verb}` : ''}`;
  };
  const unknownBlocks = gate.blocks.filter(
    (block) => block.status === 'not-published',
  );
  const leadingBlocks = gate.blocks.filter(
    (block) => block.status !== 'not-published',
  );
  const renderBlock = (block: SaleGateView['blocks'][number]) => {
    const action = remedyAction(block.remedy);
    const clockKind = CLOCK_KIND[block.id];
    const clock =
      clockKind === undefined ||
      (block.daysRemaining === undefined &&
        block.status === 'open') ? undefined : (
        <Clock
          kind={clockKind}
          remaining={block.daysRemaining}
          unit="day"
          {...(block.id === 'milk-hold' ? { label: 'Milk hold' } : {})}
          {...(block.remedy === undefined ||
          (action !== undefined && onOpenAction !== undefined)
            ? {}
            : { detail: `Next step: ${remedyText(block.remedy)}` })}
          {...(action === undefined || onOpenAction === undefined
            ? {}
            : {
                action: {
                  label: action.label,
                  onOpen: () => onOpenAction(action.id, {}),
                },
              })}
        />
      );
    return (
      <li
        key={block.id}
        className="flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1"
      >
        <Badge variant={STATUS_VARIANT[block.status]}>
          {STATUS_LABEL[block.status]}
        </Badge>
        <span className="font-medium">{block.label}</span>
        {block.detail === undefined ? null : (
          <span className={MUTED}>{block.detail}</span>
        )}
        {clock ?? (
          <>
            {block.daysRemaining === undefined ? null : (
              <span className="tabular-nums">
                {block.daysRemaining} day(s) left
              </span>
            )}
            {block.remedy === undefined ? null : action === undefined ||
              onOpenAction === undefined ? (
              <span className={MUTED}>
                Next step: {remedyText(block.remedy)}
              </span>
            ) : (
              <Button
                size="sm"
                variant="outline"
                disabled={!action.available}
                title={action.reason ?? action.description}
                aria-label={
                  action.available
                    ? action.label
                    : `${action.label} — unavailable: ${action.reason ?? action.description ?? 'disabled'}`
                }
                onClick={() => onOpenAction(action.id, {})}
              >
                {action.label}
              </Button>
            )}
          </>
        )}
      </li>
    );
  };
  const renderBlocks = (blocks: readonly SaleGateView['blocks'][number][]) => (
    <ol className="space-y-1 text-xs">{blocks.map(renderBlock)}</ol>
  );
  return (
    <section aria-label={title} className="space-y-1">
      <h4 className={HEADING}>{title}</h4>
      {leadingBlocks.length === 0
        ? renderBlocks(unknownBlocks)
        : renderBlocks(leadingBlocks)}
      {leadingBlocks.length === 0 || unknownBlocks.length === 0 ? null : (
        <details className="text-xs">
          <summary className={`${MUTED} cursor-pointer`}>
            {unknownBlocks.length} check
            {unknownBlocks.length === 1 ? '' : 's'} not published
          </summary>
          <div className="mt-1">{renderBlocks(unknownBlocks)}</div>
        </details>
      )}
      <p className={`text-[11px] ${MUTED}`}>
        Checks run in engine order; the first block is what a sale would refuse
        on. &quot;Not checked&quot; means the observation does not publish that
        check.
      </p>
    </section>
  );
}
