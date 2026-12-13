# Stage 1 - Orientation

Trace `get_herd_status` and `get_observation`: are due births, calving dates, dystocia risk, newborns, colostrum reserve/window, and mineral deficiencies visible before the window closes?

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_herd_status` registered once (`src/farmbench/tools/registry/foundation.ts:135-170`), domain `livestock`, phase `*`, read only. |
| Reachable | Pure read with optional `herd_id`, `detail`, `cursor`, `limit`; no cash or prerequisite. |
| Executed | `herdStatus` (`foundation.ts:283-560`) publishes per herd: `colostrum` (window open, reserve, newborns, fed, age), `minerals` (`mineralStatus`, state-derived), `dystociaRisk` (dam-side severity and reasons), `breeding` status/days bred, `daysOpen`, `care`, `reserves`, `bcsTrend`, `withdrawal` and alerts. |
| Effective | Colostrum status comes from `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus` (`livestock-nutrition.ts:351-372`) over the persisted birth stamp and reserve; dystocia risk from `damSideDystociaRisk(herd)`; minerals from `mineralStatus` (`:187-207`). |
| Observable | Alerts include `COLOSTRUM_WINDOW_OPEN` (with un-fed count and reserve, enabling `give_colostrum`), `CALVING_RISK` (enabling `manage_livestock`, requires `assist_birth`), `WITHDRAWAL_ACTIVE` and reserve alerts (`foundation.ts:500-540`). |
| Recoverable | Unknown herd id returns an empty list rather than crashing; the smaller `get_observation` block carries herd summaries. |

## Trace

- `get_herd_status {}` -> every herd row.
- `get_herd_status { herdId }` -> one row.
- The agent can see a due birth (`breeding.daysBred` vs gestation in the breeding window), the newborn count, the reserve, and whether the window is open before calling `give_colostrum`.
