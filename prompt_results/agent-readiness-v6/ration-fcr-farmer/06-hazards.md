# Stage 6 - Hazards

Persona tests contaminated feed, mineral correction and copper toxicity, and expects every sale outlet to enforce the same gate. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| Mold/toxin risk | `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` (`391-451`), `#feedHazardFromCatalog` (`367-382`), `FEED_COMPOSITION_CATALOG` (`346-365`) | only `mineral-mix`/`sheep-mineral` have catalog profiles |
| Night health factor | `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` (`258-272`) | - |
| Hazard trigger | `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger` | - |
| Mineral dosing | `src/farmbench/engine/livestock-nutrition.ts#mineralBalancingDose`, `#supplementMinerals`, `#assessCopperPoisoning`, `#applyCopperPoisoning`, `#COPPER_TOXICITY_WITHDRAWAL_DAYS` | live callers |
| Feed path | `feedLivestock:697-796,1033-1051` | copper vet cost, dose stamps, quarantine diagnostic |
| Sale gates | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` used by sell (`registry-livestock.ts:2833`), auction (`registry-livestock-depth.ts:284`), processing (`markets.ts:1510-1530`), product sale (`registry-livestock-sales.ts:421-448,793-801`) | shared |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | hazard codes closed; mold from assay or caller (worse only) | pass | `FEED_HAZARD_CODES:312-317`, `feedLivestock:697-713` | source-verified |
| Effective | hazard recognition covers the shipped feed SKUs | **partial** - only two SKUs have composition profiles; everything else is generic cross-use (RF-03, prior Low) | `FEED_COMPOSITION_CATALOG:346-365` | source-verified |
| Effective | moldy feed refused unless explicitly accepted, and dairy milk dumped | pass | `726-745,953-961` | source-verified |
| Effective | copper toxicity doses, treats, withdraws and records | pass | `746-793,1033-1051`; `livestock-nutrition.ts` | source-verified |
| Effective | one dose stamp per lot/year/day prevents repeat poisoning | pass | `copperDoseStampKey`, `MAX_COPPER_DOSE_STAMPS` | source-verified |
| Effective | treatment withdrawal persists and blocks sale | pass | `recordTreatment`; `livestockSaleGate` withdrawal branch | source-verified |
| Effective | all outlets share the gate | pass for sell/auction/processing/product (each calls `livestockSaleGate` or `liveHeadSaleGateBlock`) | cited above | source-verified |
| Effective | caller grade/price/health labels cannot improve settlement | pass - attestation keys ignored and echoed (`CALLER_ATTESTATION_ARG_KEYS`, `tool-validation.ts:77-120`) | source-verified |
| Recoverable | rejected feed call leaves inventory and herd untouched | pass - all refusals precede the debit loop | `feedLivestock` | source-verified |
| Settled | copper vet cost posts once via dose stamps | pass | `774-793` | source-verified |

## Trace

1. **Assay and mold.** The lot's feed-safety assay is the authority; caller `moldRisk` can only escalate. Moldy lots are refused unless `allowHazard`.
2. **Hazard.** `assessFeedHazard` returns mycotoxin, copper (catalog or forbidden-species mineral), acidosis (abrupt switch) or species cross-use with a health penalty and value factor.
3. **Copper.** With explicit acceptance, `assessCopperPoisoning` prices the dose; a once-keyed stamp prevents repeat dosing; `applyCopperPoisoning` records treatment/withdrawal and possible deaths; the vet cost posts; a quarantine diagnostic is recorded.
4. **Night.** `herdDiscipline` reads the feed card; `feedHazardHealthFactor` cuts the health contribution of a contaminated ration.
5. **Sale gate.** Sell, auction, processing and product sale all run `livestockSaleGate` (clinical sickness, standstill, quarantine, material-vector, withdrawal, certificate) before cash or a receivable posts.

## Notes

- The hazard catalog is thin: a contaminated `soy-meal` lot has no catalog hazard profile, so only the generic assay/mold path can flag it.
