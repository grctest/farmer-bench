import type { SessionDetail, TurnContext } from '@/api/types.ts';
import type { GameActionView } from '@/game/types';

/** Shared contract for domain desks rendered inside the Farm Office. */
export interface DeskProps {
  readonly context: TurnContext;
  readonly detail: SessionDetail | undefined;
  readonly actions: readonly GameActionView[];
  /** Opens an action by id, prefilling any supplied argument values. */
  readonly onOpenAction: (
    id: string,
    prefill?: Record<string, unknown>,
    targetId?: string,
  ) => void;
}
