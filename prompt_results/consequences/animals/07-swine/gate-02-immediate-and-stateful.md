# Gate 2 — Immediate and stateful (swine)

The first material effect of a swine omission mutates persisted herd, care, ration, manure or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Overstock the pen, withhold water/feed, switch rations abruptly, mix sick and clean pens, neglect sows | Feed, water, ration, movement and breeding tool schemas |
| Registration/availability predicate | No bypass registration; care ages derive from the posted ledger, not caller claims | `src/farmbench/engine/care.ts#daysSinceFed`, `#daysSinceWater` |
| Handler | Missed feed/water ages the care ledger the same Night; ration gaps score through `evaluateRation` | `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `src/farmbench/engine/care.ts#recordCareTask` |
| Engine mutation | Density above 0.85 of cap costs condition and lives; feed hazard cuts the ration's health contribution | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` |
| Scheduler/Night caller | Night tick settles the first health/mortality debit through the single death writer | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Persisted state | Care ages, ration stamps, manure accrual, `herd.disease` and mortality debt change before any sale | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | `careStatus` neglect flag and `herdRationStatus` completeness surface the first debit | `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#penCleaningDueDays` |
| Recovery action | Same-cycle correction (thin, repair, correct ration) stamps fresh care without erasing the debit | `src/farmbench/engine/care.ts#recordCareTask` |
| Buyer/disposal gate | Freshly sick, withdrawn or welfare-floor-breaching herd already fails acceptance | `src/farmbench/engine/livestock-processing.ts#DELIVERY_WELFARE_FLOOR`, `#processorDeliveryAcceptance` |
| Ledger/NAV settlement | Paid corrections post once; the first debit already moved NAV via herd value | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
