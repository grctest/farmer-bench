# Findings and fixes — winter-colony-survival farmer (current-source re-run)

Severity-ranked against HEAD `b170effb`. Evidence: `source-verified`, `runtime-probed` (Node v26 TS-stripping), `committed-artifact`. No live model provider invoked.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F37-02 | MEDIUM | `apiaryWinterSurvivors` is advisory, not the removal authority | `source-verified` | `engine/calibrated-livestock.ts:327-334`; `engine/bees.ts:1385,1432` |
| F37-03 | MEDIUM | Day-1 queen-failure checkpoint preempts orientation | `source-verified` | `engine/bees.ts:956-978` |
| F37-04 | LOW | Feed reserve quantities absent from `get_apiary_quality` | `source-verified` | `tools/registry/foundation.ts:609-663` |

### F37-02 — MEDIUM — calibrated curve advisory only

`apiaryWinterSurvivors` produces the band-midpoint expectation (probe `survivors(10)=7`) but is referenced only for the expected-survivor number and notice text (`bees.ts:1385,1432`). Actual removals use per-colony `winterLossFraction` rolls (`bees.ts:1387-1417`). **Fix:** make the calibrated expectation authoritative in the removal loop or document it explicitly as advisory and link the observation to the real authority.

### F37-03 — MEDIUM — day-1 queen checkpoint

`queenCheckpointDays = [1,120,240]` (`bees.ts:956`) with ~6.2% per-checkpoint failure can make a colony queenless on day 1, before the agent can observe/feed. **Fix:** move the first checkpoint past the first briefing (e.g. day 30) or gate it on an observation/husbandry action.

### F37-04 — LOW — feed quantities missing from quality

`foundation.ts#apiaryQuality` lacks `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks` that `ApiaryObservation` carries. **Fix:** add them to the quality row.

## Previously reported, now fixed (no longer reproducing)

- **No profitable overwintering season** — `lotLens('winter-colony-survival-farmer','wintered','lost')` at `lifecycle-drivers-environmental.ts:858`. `committed-artifact`.
- **Winter loss cosmetic** — day-365 Night removal loop live (`bees.ts:1373-1436`). `source-verified`.
- **Feed starvation dead** — `beeFeedTicksRemaining` → starvation debits (`bees-winter-storage.ts:72-88`; `operational-rule-helpers.ts:78-92`). `source-verified`.
- **Queen failure/requeen dead** — `manageBeesRequeue` functional (`registry-livestock-bees-actions.ts:726-835`) with recovery (`bees.ts:948-955,1192-1206`). `source-verified`.
- **Varroa carryover** — live (`bees.ts:1119-1123,1391-1397`). `runtime-probed`.

## Working mechanics

`CALIBRATED_APIARY` band and `winterLossFraction` live (probe: well-fed 0.313 vs neglected 0.775); autumn/spring ration penalty live (`bees-winter-storage.ts:56-70`); alerts for feed/queen/mite/starvation live (`bees.ts:763-838`); spring survivors drive honey/contracts (`registry-apiary-contracts.ts:169-175`).
