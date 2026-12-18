# Stage 3 - Ration and nutrition: good and bad

**Verdict: functional at source.** The feedlot card requires cattle-grain plus hay, silage is a real substitute, incomplete rations cut gain, abrupt switches cost health, and a grass-only finish is capped to a `standard` carcass. No runtime probe.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock action:feed` declares components, rationId, inventoryLotId, quantityKg, bunkCmPerHead, transitionDays and moldRisk (`src/farmbench/tools/livestock/livestock.ts:92-100`). | source-verified | pass |
| Reachable | `manage_livestock` is available once a herd exists (`livestock.ts:98`), and `buy_livestock` creates the herd. Feed is an M/A/E direct action. | source-verified | pass |
| Executed | `SPECIES_RATIONS.feedlot = { required: ['cattle-grain','hay'], substitutes: ['silage'] }` (`src/farmbench/engine/livestock-ration.ts:68-72`). `evaluateRation` returns completeness 1 and output 1 for grain+hay, 0.7 when a substitute covers the gap, and 0.45 when no substitute does (`livestock-ration.ts:282-293`). The feed handler records `feedLot.components`, `phase` and the ration-change day (`src/farmbench/tools/livestock/registry-livestock.ts:589-645, 797-802, 970-990`). | source-verified | pass |
| Effective | The Night `herdDiscipline` consumes the same `evaluateRation` result: gain x completeness, yield x 0.85 for substitute-only and x 0.6 otherwise (`src/farmbench/engine/livestock-husbandry.ts:280-315`). `rationSwitchPenalty` charges 0.6 health/day for 7 days after a switch (`livestock-ration.ts:438-456`, consumed at `livestock-husbandry.ts:355-370`). The per-phase feed and water need come from the catalog: 10 kg feed and 40 L water per head per day (`animals.json:59-76`, divided by 4 in `herdSufficiency`, `src/farmbench/engine/livestock-tick-helpers.ts:259-384`). | source-verified | pass |
| Observable and recoverable | `herdRationProjection` publishes completeness, missing lines, substitute-only state and the switch penalty (`src/farmbench/engine/observe-alerts.ts:4070-4140`). An incomplete strict feed returns `PRECONDITION_FAILED` with `RATION_INCOMPLETE`, missing components and the `allowIncompleteRation` opt-in (`registry-livestock.ts:646-675`). | source-verified | pass |
| Settled and durable | Feed reserve and value move on the herd; the consumed value posts `feed`/`inventory` (`src/farmbench/engine/livestock-tick.ts:679-701`). Ration state persists in `HerdState.feedLot`. | source-verified | pass |
| Repeatable and economical | Feed at 30c/kg grain and 18c/kg hay: a 5+5 kg mix is 240c/head/day, so 180 days x 60 head = 2,592,000c. Silage at 6c/kg is far cheaper but caps output at 0.7. | source-verified (arithmetic) | pass |

## Trace

- **Public tool/action:** `manage_livestock action:feed`.
- **Registration/availability:** `livestockToolEntries`, order 81, phase M/A/E, available when `state.livestock.length > 0`.
- **Handler:** `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` feed branch.
- **Engine mutation:** `HerdState.feedLot` (components, phase, rationId, feedLotId, last change day), feed reserve draw, inventory debit.
- **Scheduler/Night caller:** `advanceHerdForTick` -> `herdDiscipline` on the Night tick (`src/farmbench/engine/livestock-tick.ts:849-866`).
- **Persisted state/invariants:** `HerdState.feedLot`, feed reserve fields, `assertLivestock`.
- **Observation/alert:** `herdRationProjection`, ration notices.
- **Ledger/NAV settlement:** `feed` expense against `inventory`; feed reserve value is part of inventory NAV (`src/farmbench/engine/scoring.ts:776-778`).

## Good versus bad practice

- **Good:** `components: ['cattle-grain','hay']`, steady water, 7-day transitions. Output multiplier 1.
- **Hay-only (grass finish):** missing `cattle-grain`, no substitute present -> 0.45 gain/yield, and `beefCarcassGrade` caps at `standard` because `evaluateRation('feedlot', ['hay']).complete` is false (`src/farmbench/engine/livestock-processing.ts:296-330`). `standard` carries a 28% grade haircut (`src/farmbench/engine/grade-discounts.ts:15-22`), so the grass-only penalty is a priced outcome, not a note.
- **Silage-only:** missing both required lines, substitute present -> 0.7 output, and the same `standard` carcass cap.
- **Abrupt switch:** 0.6 health/day for up to 7 days.
- **Water restriction in heat:** `heatIntakeFactor` adds a -0.1 penalty when `waterAvailable === false` (`livestock-ration.ts:989`), so dry heat + no water compounds the intake cut.

## Findings

- None blocking in this stage. FB-F9 (no heat-driven water-need uplift) is recorded separately.
