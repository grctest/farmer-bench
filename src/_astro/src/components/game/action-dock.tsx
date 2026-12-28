import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useStore } from '@/hooks/use-store';
import { favoriteToolsStore } from '@/state/ui-state';
import type { GameActionGroup } from '@/game/action-catalog';
import {
  ACTION_INTENTS,
  type ActionIntentId,
  capActions,
  consequenceLine,
  costLine,
  groupActionsByIntent,
  verbTag,
} from '@/game/action-intents';
import type { GameActionView } from '@/game/types';

// @lat: [[web-client#Web client#Components#Action dock]]
export interface DockRecommendation {
  readonly action: GameActionView;
  readonly reason: string;
}

function matchesQuery(action: GameActionView, query: string): boolean {
  if (query.length === 0) return true;
  const needle = query.toLowerCase();
  return (
    action.label.toLowerCase().includes(needle) ||
    action.verb.toLowerCase().includes(needle) ||
    action.description.toLowerCase().includes(needle)
  );
}

function sortedActions(
  actions: readonly GameActionView[],
): readonly GameActionView[] {
  return [...actions].sort(
    (left, right) =>
      Number(right.available) - Number(left.available) ||
      left.label.localeCompare(right.label),
  );
}

/** One chore as a two-line button: what it does, then what it costs. */
function ActionChip({
  action,
  onOpen,
  pinned,
  onTogglePin,
}: {
  action: GameActionView;
  onOpen: (action: GameActionView, source?: 'chip' | 'recommendation') => void;
  pinned?: boolean;
  onTogglePin?: () => void;
}) {
  const line = action.available
    ? consequenceLine(action.description)
    : (action.reason ?? 'Not available right now');
  return (
    <div className="flex flex-col">
      <button
        type="button"
        disabled={!action.available}
        data-game-action={action.id}
        title={action.reason ?? action.description}
        onClick={() => onOpen(action)}
        className={`fb-focus fb-press rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
          action.available
            ? 'bg-background hover:border-primary/60 hover:bg-muted/60'
            : 'cursor-not-allowed opacity-60'
        }`}
      >
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium leading-tight">
          {action.label}
        </span>
        <span
          className={`shrink-0 text-[10px] uppercase tracking-wide ${
            action.available
              ? 'text-muted-foreground'
              : 'flex items-center gap-0.5 text-warning'
          }`}
        >
          {action.available ? (
            verbTag(action.verb)
          ) : (
            <>
              <svg
                viewBox="0 0 24 24"
                className="h-3 w-3"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M7 10V7a5 5 0 0 1 10 0v3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor" />
              </svg>
              Locked
            </>
          )}
        </span>
      </span>
      <span
        className={`mt-0.5 block text-xs leading-snug ${
          action.available ? 'text-muted-foreground' : 'text-warning'
        }`}
      >
        {line}
      </span>
      {action.available ? (
        <span className="mt-0.5 block text-[11px] tabular-nums text-muted-foreground">
          {costLine(action)}
        </span>
      ) : null}
      </button>
      {onTogglePin === undefined ? null : (
        <button
          type="button"
          aria-label={
            pinned === true ? `Unpin ${action.label}` : `Pin ${action.label}`
          }
          onClick={onTogglePin}
          className="mt-0.5 self-end rounded px-1 text-[10px] text-muted-foreground hover:bg-muted"
        >
          {pinned === true ? '★ Pinned' : '☆ Pin'}
        </button>
      )}
    </div>
  );
}

/**
 * Action dock: one recommended chore, then intent tabs, a search box and
 * compact chore chips. The engine's verbs become player intents; the verb
 * stays on each chip as a sub-label.
 */
export function ActionDock({
  groups,
  advanceActions,
  recommendation,
  defaultIntent,
  coach,
  onDismissCoach,
  busy,
  onOpen,
  onOpenToolIndex,
}: {
  groups: readonly GameActionGroup[];
  advanceActions: readonly GameActionView[];
  recommendation?: DockRecommendation;
  /** Suggested tab from the current map selection; an explicit click wins. */
  defaultIntent?: ActionIntentId;
  /** First-day tip pointing at the recommended chore. */
  coach?: boolean;
  onDismissCoach?: () => void;
  busy: boolean;
  onOpen: (action: GameActionView, source?: 'chip' | 'recommendation') => void;
  /** Opens the full tool index for actions the dock does not surface. */
  onOpenToolIndex?: () => void;
}) {
  const [query, setQuery] = useState('');
  const [intent, setIntent] = useState<ActionIntentId | undefined>();
  const [expandedFor, setExpandedFor] = useState<string | undefined>();
  const favorites = useStore(favoriteToolsStore);
  const toggleFavorite = (toolName: string): void => {
    favoriteToolsStore.set(
      favorites.includes(toolName)
        ? favorites.filter((entry) => entry !== toolName)
        : [toolName, ...favorites],
    );
  };
  const intentGroups = useMemo(() => groupActionsByIntent(groups), [groups]);
  const timeActions = advanceActions;
  const searching = query.trim().length > 0;
  const activeIntent =
    intent ??
    defaultIntent ??
    intentGroups[0]?.intent.id ??
    (timeActions.length === 0 ? undefined : 'time');
  const activeGroup = intentGroups.find(
    (group) => group.intent.id === activeIntent,
  );
  const visible = searching
    ? intentGroups.flatMap((group) =>
        group.actions.filter((action) => matchesQuery(action, query)),
      )
    : activeIntent === 'time'
      ? timeActions
      : (activeGroup?.actions ?? []);
  const sorted = sortedActions(visible);
  const openActions = sorted.filter((action) => action.available);
  const lockedActions = sorted.filter((action) => !action.available);
  const capKey = `${activeIntent ?? 'all'}:${query}`;
  const staged = capActions(openActions, expandedFor === capKey);
  const countFor = (id: ActionIntentId): number =>
    id === 'time'
      ? timeActions.filter((action) => action.available).length
      : (
          intentGroups.find((group) => group.intent.id === id)?.actions ?? []
        ).filter((action) => action.available).length;
  const intents =
    timeActions.length === 0
      ? ACTION_INTENTS.filter((entry) => entry.id !== 'time')
      : ACTION_INTENTS;
  return (
    <Card>
      <CardHeader>
        <CardTitle>What will you do?</CardTitle>
        <CardDescription>
          Pick one chore. Each confirmed chore uses one round of the day.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {coach !== true ? null : (
          <div className="flex items-start gap-2 rounded-lg border border-dashed border-primary/50 bg-primary/5 px-3 py-2 text-xs">
            <span aria-hidden="true" className="text-base leading-none">
              ☞
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                New here? Start with the recommended chore.
              </p>
              <p className="text-muted-foreground">
                It is the safest next step. The rest of the farm can wait a
                round.
              </p>
            </div>
            {onDismissCoach === undefined ? null : (
              <button
                type="button"
                aria-label="Dismiss tip"
                onClick={onDismissCoach}
                className="rounded px-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                ×
              </button>
            )}
          </div>
        )}
        {recommendation === undefined ? null : (
          <div className="rounded-lg border border-primary/40 bg-primary/5 px-3 py-2">
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Recommended
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {recommendation.action.label}
                </p>
                <p className="text-xs text-muted-foreground">
                  {recommendation.reason}
                </p>
              </div>
              <Button
                size="sm"
                disabled={busy || !recommendation.action.available}
                onClick={() => onOpen(recommendation.action, 'recommendation')}
              >
                Do it
              </Button>
            </div>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Chore categories"
          className="flex flex-wrap gap-1"
        >
          {intents.map((entry) => {
            const count = countFor(entry.id);
            const selected = !searching && entry.id === activeIntent;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={selected}
                title={entry.blurb}
                onClick={() => {
                  setQuery('');
                  setIntent(entry.id);
                }}
                className={`fb-focus fb-press rounded-full border px-2.5 py-1 text-sm ${
                  selected ? 'bg-foreground text-background' : 'hover:bg-muted'
                }`}
              >
                {entry.label}
                <span className="ml-1 tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            aria-label="Search chores"
            placeholder="Search every chore…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-7 max-w-xs text-sm"
          />
          {searching ? (
            <span className="text-xs text-muted-foreground">
              {visible.length} match{visible.length === 1 ? '' : 'es'} across
              every category
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">
              {activeIntent === 'time'
                ? 'Move the clock'
                : (activeGroup?.intent.blurb ?? '')}
            </span>
          )}
        </div>

        {visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {searching
              ? 'No chore matches that search.'
              : 'Nothing is available in this category right now.'}
          </p>
        ) : searching ? (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {sorted.map((action) => (
              <ActionChip
                key={action.id}
                action={action}
                onOpen={onOpen}
                pinned={favorites.includes(action.toolName)}
                onTogglePin={() => toggleFavorite(action.toolName)}
              />
            ))}
          </div>
        ) : (
          <>
            {openActions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing here is available right now; the locked chores below say
                why.
              </p>
            ) : (
              <div className="space-y-1.5">
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {staged.shown.map((action) => (
                    <ActionChip
                      key={action.id}
                      action={action}
                      onOpen={onOpen}
                      pinned={favorites.includes(action.toolName)}
                      onTogglePin={() => toggleFavorite(action.toolName)}
                    />
                  ))}
                </div>
                {staged.hidden === 0 ? null : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setExpandedFor(capKey)}
                  >
                    Show all {openActions.length} open chores
                  </Button>
                )}
              </div>
            )}
            {lockedActions.length === 0 ? null : (
              <details className="rounded-lg border border-dashed px-2 py-1">
                <summary className="cursor-pointer text-xs text-muted-foreground">
                  {lockedActions.length} locked chore
                  {lockedActions.length === 1 ? '' : 's'} - what unlocks later
                </summary>
                <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                  {lockedActions.map((action) => (
                    <ActionChip
                      key={action.id}
                      action={action}
                      onOpen={onOpen}
                      pinned={favorites.includes(action.toolName)}
                      onTogglePin={() => toggleFavorite(action.toolName)}
                    />
                  ))}
                </div>
              </details>
            )}
          </>
        )}
        {onOpenToolIndex === undefined ? null : (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-2">
            <span className="text-[11px] text-muted-foreground">
              Need a specialist or rare action?
            </span>
            <Button size="sm" variant="outline" onClick={onOpenToolIndex}>
              All tools
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
