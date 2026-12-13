# Stage 1 - Orientation

Trace `get_herd_status`, `get_observation`, and `track_condition mode=start|stop`: are condition, history, trend, reserve days, quality, freeze state, and next actions discoverable?

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_herd_status` registered once (`src/farmbench/tools/registry/foundation.ts:135-170`, domain `livestock`, phase `*`); `track_condition` registered once (`src/farmbench/tools/registry/animal-care.ts:903-985`, domain `livestock`, phase M/A/E, `available` when livestock exist). |
| Aliases | `herd_id` mirrored to `herdId` by `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `detail`, `cursor`, `limit` pagination on the status read (`foundation.ts:142-168`). |
| Reachable | Reads need no cash; `track_condition` needs a herd. |
| Executed | `herdStatus` (`foundation.ts:283-560`) builds condition score (persisted or health-derived), reserves, BCS trend, housing/bunk, withdrawal, care, colostrum, minerals and alerts. `track_condition` seeds or clears the bounded history and returns the trend (`animal-care.ts:917-985`). |
| Effective | Trend is `bcsTrend(herd.conditionScoreHistory)` from `src/farmbench/engine/livestock-depth.ts#bcsTrend` (`livestock-depth.ts:44-80`), computed only from real stored scores. |
| Observable | Status publishes `conditionScore`, `bcsTrend`, `reserves` (feed/water days, quality, frozen fraction, alerts), `waterReserveL`, `herdRationStatus`, plus herd alerts. |
| Recoverable | `track_condition stop` clears history (documented); `start` reseeds from the current score. |

## Trace

- `get_herd_status { herdId?, detail, cursor, limit }` -> `herdStatus` -> one row per herd.
- `track_condition { herdId, mode }` -> history seeded (`[conditionScore]` or `[]`) or dropped; response carries `history` and `trend`.
- Next actions: alerts name `manage_livestock`, `manage_water`, `give_colostrum`, `get_observation`, `manage_herd_work`.
