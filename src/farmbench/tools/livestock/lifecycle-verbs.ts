/**
 * Guided lifecycle verbs for the livestock desk (P-04-3).
 *
 * Purpose: one table that says, for each lifecycle verb an agent asks about,
 * whether the engine really supports it and which registered tool performs it.
 * A verb with no engine support carries the honest enabling path instead of
 * opening a dead dialog. Owner: tools/livestock; Sync: `enablingTool` values
 * are tool names checked against the registry by the lifecycle-verbs test, and
 * an unavailable verb must keep `enablingTool: null` plus a reason.
 */

/** Lifecycle verbs the livestock/poultry reports ask for. */
export type LifecycleVerbId =
  | 'incubate'
  | 'place'
  | 'molt'
  | 'cull'
  | 'pickup'
  | 'dump';

/** One guided verb: supported tool or an honest unavailable state. */
export interface LifecycleVerbGuide {
  readonly verb: LifecycleVerbId;
  readonly label: string;
  readonly available: boolean;
  /** Registered tool that performs the verb; null when unavailable. */
  readonly enablingTool: string | null;
  /** Tool action that performs the verb, when the tool is action-scoped. */
  readonly action?: string;
  /** Other registered tools that reach the same outcome. */
  readonly alternateTools?: readonly string[];
  /** Scheduled-item kind the verb books, when it is not a work order. */
  readonly scheduledItemKind?: string;
  /** Whether the engine has a work-order operation for this verb. */
  readonly workOrderExists?: boolean;
  /** Why an unavailable verb is unavailable, or how a supported one routes. */
  readonly reason?: string;
  /** Tools that resolve the need when the verb itself is unavailable. */
  readonly enablingPath?: readonly string[];
}

/**
 * The lifecycle verb guide, in report order.
 *
 * Pickup is a scheduled receivable item booked by the sale tool, not a work
 * order, so a UI should read the scheduled item rather than invent a pickup
 * order. There is no player-initiated dump verb: the bulk-tank sale gate dumps
 * automatically, and the player can only prevent it (cool the tank, treat
 * mastitis) or read the graded dump share.
 */
export const LIFECYCLE_VERB_GUIDE: readonly LifecycleVerbGuide[] = [
  {
    verb: 'incubate',
    label: 'Set hatching eggs in the incubator',
    available: true,
    enablingTool: 'manage_poultry',
    action: 'set_eggs',
    workOrderExists: false,
  },
  {
    verb: 'place',
    label: 'Place hatched chicks under the housing cap',
    available: true,
    enablingTool: 'manage_poultry',
    action: 'place',
    workOrderExists: false,
  },
  {
    verb: 'molt',
    label: 'Force a layer molt (priced persistency reset)',
    available: true,
    enablingTool: 'manage_poultry',
    action: 'molt',
    workOrderExists: false,
  },
  {
    verb: 'cull',
    label: 'Economic cull of live head',
    available: true,
    enablingTool: 'cull_livestock',
    alternateTools: ['manage_livestock'],
    workOrderExists: false,
  },
  {
    verb: 'pickup',
    label: 'Schedule a processor or product pickup',
    available: true,
    enablingTool: 'sell_product',
    scheduledItemKind: 'processing',
    workOrderExists: false,
    reason:
      'Pickup is a scheduled receivable item booked by sell_product (schedulePickup:true or channel:processor), not a work order; read the scheduled item instead of opening a pickup order.',
  },
  {
    verb: 'dump',
    label: 'Player-initiated milk dump',
    available: false,
    enablingTool: null,
    workOrderExists: false,
    reason:
      'No player-initiated dump verb exists. The bulk-tank sale gate dumps automatically when the tank is too warm or SCC is too high; manage_dairy action=get_dairy_status reports the graded dump share.',
    enablingPath: [
      'manage_dairy action=get_dairy_status',
      'manage_dairy action=cool_tank',
      'manage_dairy action=treat_mastitis',
    ],
  },
];
