# Stage 3 - Ration and nutrition: good and bad

**Verdict: partially functional.** The starter/grower/finisher gate is live and the engine boundary is 21/42 days, not the stale planning prose. The one defect is that the 7-day switch penalty is health-only rather than a gain penalty. Findings: **BR-22 (Low), B-F3 (Low, documentation)**.

Run identity as in `README.md`; no run was executed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=feed` admits `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk` (`src/farmbench/tools/livestock/livestock.ts` description; keys admitted in `src/farmbench/tools/input-schema-fallbacks.ts`). |
| Reachable | pass | All three broiler feed SKUs ship in `src/farmbench/catalog/data/products/feed.json` (`broiler-starter` 55c/kg, `broiler-grower` 50c/kg, `broiler-finisher` 45c/kg) and are orderable through the input market. |
| Executed | pass | `feedLivestock` persists `feedLot.components`, the reserve, `lastRationChange*` on an abrupt switch, and `evaluateRation` is re-read every tick by `herdDiscipline`. |
| Effective | partial | A wrong-phase bin gets an incomplete-ration multiplier (0.45, or 0.7 with a substitute) *and* a x0.6 phase-miss gain multiplier. But `rationSwitchPenalty` only subtracts health (0.6/night for 7 nights), so a mid-cycle switch does not directly cost gain (BR-22). |
| Observable | pass | The feed result returns `rationComplete`, `missingComponents`, `outputMultiplier`, `feedHazardCode`, `hazardNote`; `get_herd_status` publishes the ration readout; the phase boundary is published by `broilerPhaseReadout`. |
| Settled | pass | Each fed component lot is debited from inventory and credited to the herd reserve at its carried value; consumed feed posts `feed`/`inventory` at Night. |
| Repeatable | pass | Feeding is a normal repeated action; the persisted component list survives the tick. |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `manage_livestock action=feed` | source-verified | `components` capped at 8, `transitionDays` admitted; incomplete rations are refused unless `allowIncompleteRation` is passed (dispatch-tolerant, not in the provider schema - see BR-23). |
| Availability | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | source-verified | `available: state.livestock.length > 0`, `prerequisite: livestock`. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` | source-verified | Validates lot unit `kg` and ration-card membership, checks feed holds, calls `evaluateRation(herd.speciesId, components, herd.daysSinceBirth, persistedMix)`, stamps the `feedLot` seam. |
| Engine mutation | `feedReserveKg`, `feedReserveValueCents`, `feedQuality`, `feedLot.components`, `feedLot.phase`, `feedLot.lastRationChangeYearIndex/Day`, health | source-verified | `assessFeedHazard` can add an acidosis health debit on an abrupt switch. |
| Scheduler/Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` -> `herdDiscipline` -> `evaluateRation`/`broilerPhaseForAge`/`rationSwitchPenalty` | source-verified | Every tick re-derives the ration penalty from persisted age and components. |
| Persisted state/invariants | `feedLot` seam on `HerdState`; `src/farmbench/engine/state/foundation-seams.ts#FeedLotState` | source-verified | Components are a bounded string list. |
| Observation | `HerdRationStatus` via `herdRationStatus`; `broilerPhaseReadout` in `src/farmbench/tools/registry/foundation.ts` | source-verified | Current phase and days to next phase are agent-visible. |
| Ledger/NAV | `postLedgerEntry` (feed/inventory) at Night; inventory debit on feed | source-verified | Feed consumed is charged at carried value. |

## Findings

- **BR-22 (Low)** - the 7-day switch penalty is a health penalty, not a gain multiplier.
- **B-F3 (Low)** - planning prose says 0-14/14-28/28-63; the shipped engine's single operative boundary is `BROILER_PHASES = 21/42/10,000` days, and the catalog feed notes agree (starter 0-21, grower 22-42, finisher 43+).

## Notes

- Phase-boundary resolution: the engine consumes `BROILER_PHASES` through `broilerPhaseForAge` in `evaluateRation`, `herdDiscipline` and `broilerPhaseReadout`. The 14/28 planning numbers have no engine caller.
- Daily need: 0.11 kg/head/day feed and 0.22 L/head/day water (catalog), consumed at 0.0275 kg and 0.055 L per phase tick.
- Not re-probed: live ration scoring.
