/** Named run limits shared by the dispatcher, provider loop, and seasons.
 *
 * One home for the numeric contract: the args cap, transcript retention, crop
 * year length, and the hard concurrency ceiling. Environment/operator settings
 * may lower these, never raise them. A round's tool-call count is not capped:
 * the farm's crew, machine, cash and storage budgets are the real governors.
 */

// @lat: [[runner-internals#Runner internals#Guards, limits, and validation]]
/** Maximum serialized tool-argument payload in bytes. */
export const MAX_ARGS_BYTES = 64 * 1024;

/** Maximum retained idempotency call identifier length. */
export const MAX_CALL_ID_CHARS = 256;

/** In-memory transcript tail retained after phase persistence (PF-07/PF-15). */
export const MAX_TRANSCRIPT_ENTRIES = 5_000;

/** Largest agent-visible tool result payload before a bounded summary. */
export const MAX_TOOL_RESULT_BYTES = 512 * 1024;

/** Maximum preview chars retained when a tool result is bounded. */
export const MAX_TOOL_RESULT_PREVIEW_CHARS = 2_000;

/** Preview chars reserved for decision-critical fields (deadlines, alerts). */
export const MAX_CRITICAL_RESULT_PREVIEW_CHARS = 1_200;

/** Frozen crop-year length (days) used by the clock and date helpers. */
export { DAYS_PER_CROP_YEAR, TICKS_PER_CROP_YEAR } from '../core/calendar.ts';

/** Hard ceiling on season concurrency, regardless of operator settings. */
export const MAX_PARALLEL_RUNS_CAP = 32;
