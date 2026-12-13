import type { BatchCall, ToolView, TurnContext } from '@/api/types.ts';

export type GameVerb =
  | 'crops'
  | 'forage'
  | 'animals'
  | 'people'
  | 'market'
  | 'advance'
  | 'specialist';

export interface GameContext {
  readonly turn: TurnContext;
  readonly tools: ReadonlyMap<string, ToolView>;
}

export interface GameTarget {
  readonly id: string;
  readonly label: string;
  readonly detail?: string;
}

export interface GameOption {
  readonly value: string;
  readonly label: string;
  readonly detail?: string;
}

export type GameInputKind = 'select' | 'number' | 'boolean' | 'text';

export interface GameInput {
  readonly key: string;
  readonly label: string;
  readonly kind: GameInputKind;
  readonly hint?: string;
  readonly options?: readonly GameOption[];
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly defaultValue?: string | number | boolean;
  readonly allowEmpty?: boolean;
  readonly optional?: boolean;
}

export interface GameActionDefinition {
  readonly id: string;
  readonly verb: GameVerb;
  readonly label: string;
  readonly description: string;
  readonly toolName: string;
  readonly targetArg?: string;
  readonly targetEntity?: 'field' | 'herd';
  readonly fixedArgs?: Record<string, unknown>;
  readonly extraInputs?: readonly string[];
  readonly suggested?: (context: TurnContext) => Record<string, unknown>;
}

export interface GameActionView extends GameActionDefinition {
  readonly available: boolean;
  readonly domain?: string;
  readonly propertyKeys: readonly string[];
  readonly suggestedValues: Record<string, unknown>;
  readonly reason?: string;
  readonly targets: readonly GameTarget[];
  readonly inputs: readonly GameInput[];
  /** False when the tool refuses a dry run, so Review cannot promise a preview. */
  readonly acceptsDryRun?: boolean;
}

export interface GameChoice {
  readonly targetId?: string;
  readonly values: Record<string, unknown>;
}

export interface GameActionPlan {
  readonly action: GameActionView;
  readonly calls: readonly BatchCall[];
  readonly args: Record<string, unknown>;
}
