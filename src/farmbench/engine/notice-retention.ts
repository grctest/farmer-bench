/** Bounded notice history retention for durable, observable notice feeds.
 *
 * Purpose: `state.notices` is append-only across a crop year, so every
 * observation would rebuild and sort ~1,500 historical notices before the
 * 100-notice cap. Nightly retention keeps only the newest history window so
 * observation cost stays bounded while recent notices remain actionable.
 * Owner: engine/notice-retention.ts. Sync: run from the Night tick only.
 */
import type { FarmState } from './state/types.ts';

/** Maximum persisted notices kept across yearly history. */
export const MAX_PERSISTED_NOTICES = 400;

/** Keeps the newest `MAX_PERSISTED_NOTICES` notice records. */
export function pruneNoticeHistory(state: FarmState): FarmState {
  if (state.notices.length <= MAX_PERSISTED_NOTICES) return state;
  return {
    ...state,
    notices: state.notices.slice(-MAX_PERSISTED_NOTICES),
  };
}
