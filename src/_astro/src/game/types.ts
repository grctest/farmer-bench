import type { BatchCall, ToolView, TurnContext } from '@/api/types.ts';

// @lat: [[operator-dashboard#Web client#Game logic#Game types]]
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
  /** Optional optgroup heading, e.g. a product category. */
  readonly group?: string;
  /** Shown but not selectable; the label or detail carries the reason. */
  readonly disabled?: boolean;
}

export type GameInputKind =
  | 'select'
  | 'multiselect'
  | 'list'
  | 'number'
  | 'boolean'
  | 'text';

export type ActionRisk = 'read' | 'spend' | 'irreversible';

export interface GameInput {
  readonly key: string;
  readonly label: string;
  readonly kind: GameInputKind;
  readonly hint?: string;
  /** A concrete example value the player can copy. */
  readonly example?: string;
  /** What the engine does when the field is left blank. */
  readonly blankBehavior?: string;
  readonly placeholder?: string;
  readonly unit?: string;
  readonly options?: readonly GameOption[];
  /** Keep free text editable while offering the options as suggestions. */
  readonly allowCustom?: boolean;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly defaultValue?: string | number | boolean;
  /** One-tap values for a numeric field. */
  readonly quickValues?: readonly number[];
  readonly allowEmpty?: boolean;
  readonly optional?: boolean;
  /** Whole numbers only; the dialog refuses a fractional value. */
  readonly integer?: boolean;
}

export interface GameActionDefinition {
  readonly id: string;
  readonly verb: GameVerb;
  readonly label: string;
  readonly description: string;
  readonly toolName: string;
  readonly targetArg?: string;
  readonly targetEntity?: 'field' | 'herd' | 'incident';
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
  /** Further de-aliased arguments the dialog can add on request. */
  readonly moreInputs?: readonly GameInput[];
  /** False when the tool refuses a dry run, so Review cannot promise a preview. */
  readonly acceptsDryRun?: boolean;
  /** True for tools that only read the farm, so the dialog can say so. */
  readonly readOnly?: boolean;
  /** How much the player has at stake: a read, cash/time, or no way back. */
  readonly risk?: ActionRisk;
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
