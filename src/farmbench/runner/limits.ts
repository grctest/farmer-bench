/** Named run limits shared by the dispatcher, provider loop, and seasons.
 *
 * One home for the numeric contract: the args cap, per-round call cap, crop
 * year length, and the hard concurrency ceiling. Environment/operator settings
 * may lower these, never raise them.
 */

/** Maximum serialized tool-argument payload in bytes. */
export const MAX_ARGS_BYTES = 64 * 1024;

/** Maximum tool calls a single round may batch. */
export const MAX_TOOL_CALLS_PER_ROUND = 12;

/** Frozen crop-year length (days) used by the clock and date helpers. */
export const DAYS_PER_CROP_YEAR = 365;

/** Hard ceiling on season concurrency, regardless of operator settings. */
export const MAX_PARALLEL_RUNS_CAP = 32;
