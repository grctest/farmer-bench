# Gate 2 — Immediate and stateful (swine)

The first material effect of a swine omission mutates persisted herd, care, ration, manure or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Omission is expressed by not calling `manage_livestock action=feed/water`, by buying over `HERD_CAPACITY_CAPS.swine`, or by calling `manage_livestock action=sell` on an out-of-condition herd; tool schemas come from `exportToolSchemas`. | `src/farmbench/tools/registry.ts#exportToolSchemas`; `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` |
| Registration/availability predicate | `HERD_HOUSING_CAPS.swine = 100` is duplicated from the buy-side cap, so an agent cannot raise density through an argument; `careStatus` requires a real ledger (`hasLedger`) before reporting due work. | `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`; `src/farmbench/engine/care.ts#CareStatus`, `#careStatus` |
| Handler | `feedLivestock`/`waterLivestock` update reserves and ledger; `manageBees`-style direct charge is not used for swine; `manageManure` writes manure lots. | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`; `src/farmbench/engine/care.ts#recordCareTask` |
| Engine mutation | `evaluateRation` scores the four-component swine ration; `assessBunkSpace` returns `BUNK_CROWDED` with an intake discount at 30 cm/head; `penManureKgPerDay` accrues `DAILY_MANURE_KG_PER_HEAD.swine`; `advanceHerdDisease` stamps severity/14-day quarantine on a hit. | `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `#BUNK_CM_PER_HEAD`, `#assessBunkSpace`; `src/farmbench/engine/grazing.ts#penManureKgPerDay`, `#DAILY_MANURE_KG_PER_HEAD`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` |
| Scheduler/Night caller | `advanceHerdForTick` folds ration, bunk, heat and mortality into `HerdState`; `settleMortality` writes integer head loss and debt on the Night path; `settlementSweepsNight` sweeps MMP deadlines. | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` |
| Persisted state | `HerdState.feedReserveKg`, `waterQuality`, `rationSwitchStamp`, `healthPct`, `disease`, `mortalityDebt`, `manureDebt` (extended systems), plus care-task ledger rows. | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | `daysSinceFed`/`daysSinceWater` and `herdIsNeglected` expose the first due-work signal; `careStatus.neglected` and reasons feed `get_herd_status` and observation alerts. | `src/farmbench/engine/care.ts#daysSinceFed`, `#daysSinceWater`, `#herdIsNeglected`, `#careStatus` |
| Recovery action | A feed/water or pen-cleaning chore charges the labour account and stamps the ledger; a vet call via `recordTreatment` starts a withdrawal. | `src/farmbench/engine/care.ts#recordCareTask`; `src/farmbench/engine/livestock-health.ts#recordTreatment` |
| Buyer/disposal gate | `livestockSaleGate` reads the just-stamped quarantine/withdrawal; `processorDeliveryAcceptance` reads the just-stamped welfare score and weight bounds. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#processorWeightBounds` |
| Ledger/NAV settlement | `postLedgerEntry` balances the immediate feed/vet cost; `computeNav` revalues the herd at its new health/head. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
