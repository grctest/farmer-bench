# Stage 7 - Profit, invariants, and repeatability

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Check | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Coexistence validity | Pass | both domains stay valid after each seam mutation; Night-close invariants run every day | `state/invariants.ts#assertStateInvariants`; `facade.ts:333-340` |
| Combined NAV | Pass | one NAV sums fields, herds, inventory, structures, machinery and liabilities; both enterprises land in it once | `scoring.ts#computeDetailedNav`; `state/nav.ts#detailedNavSync` | source-verified |
| Shared costs | Pass | one ledger for both enterprises; feed, wages, repairs and sales all post there | `engine/ledger.ts` | source-verified |
| Seam cycle | Pass (mechanically) | forage -> feed -> manure -> soil is repeatable each year; honey harvest repeats per apiary day | `forage.ts#applyForageWorkOrderCompletion`; `manure.ts#applyManure`; `registry-apiary-harvest.ts#harvestApiaryHoney` | source-verified |
| Cross-domain production proof | Partial | the manure return changes soil nutrients (source) and the pollination factor changes stand quality (source), but no run was executed to show the combined effect on cash | - | source-only |
| Forage budget alert binding | Partial | F19-02: the winter budget closure projects demand from `dailyWinterStoredForageRationKgPerHead` on a fixed mid-winter day, not from the herd's persisted ration, reserves or pasture intake | `engine/forage.ts:1486-1509,1523-1592`; `engine/livestock-nutrition.ts:39-59` | source-verified |
| Alert enabling tools | Partial | `forageAlerts` entries omit `enablingTool` and the advisory marker (IG-01) | `engine/forage.ts:1595-1650` | source-verified |
| Terminal run | Not verified | no fixed-seed 365-day run | - | runtime not re-probed |
| Economic viability | Not established | combined profitability under one seed is unproven | - | not executed |

## Assessment

Technically **Partially functional**: coexistence, shared capacity, shared
ledger, NAV and the two return flows are wired and invariant-checked. The
remaining gaps are the advisory forage budget (F19-02) and alert metadata
(IG-01); both are observability rather than settlement.

Economically **not established**. A coexistence count is not proof that the
cross-domain flow changed production or cash, and this audit executed
nothing.
