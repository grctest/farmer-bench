// @lat: [[operator-dashboard#Operator dashboard#Jobs and live events]]
/** Bounds shared by the operator API schemas and the AI cockpit form.
 *
 * Kept in a self-contained module (no imports) so the browser bundle can use
 * the same numbers as the server schema without pulling in the protocol.
 */
export const JOB_YEARS_MAX = 100;
export const JOB_RUNS_MAX = 101;
export const JOB_DAYS_MAX = 3_650;
export const JOB_SEASON_MODELS_MAX = 32;
export const JOB_SEASON_SEEDS_MAX = 101;

/** Session span choices: simulated days that share one provider conversation. */
export const SESSION_SPAN_DAYS = [1, 7, 30, 90, 365] as const;

export type SessionSpanDays = (typeof SESSION_SPAN_DAYS)[number];
