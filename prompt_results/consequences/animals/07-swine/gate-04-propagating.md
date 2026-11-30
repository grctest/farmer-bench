# Gate 4 — Propagating (swine)

Swine damage must reach coupled pens, shared water/workers, manure zones, buyers and processors through real paths.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_manure`/`manage_livestock action=reserves` and spray/work-order tools provide the only public couplings; there is no `spread_disease` action in `MANAGE_LIVESTOCK_ACTIONS`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` |
| Registration/availability predicate | Pen manure spread requires zoned state and a `PenSpreadPlan`; `applyPenManureZoneSpread` is called only from the zoned crop-commit path, not the legacy whole-field path. | `src/farmbench/engine/grazing.ts#penManureZoneSpread`, `#MANURE_CAPTURE_SHARE`; `src/farmbench/engine/crop-zone-commit.ts#applyPenManureZoneSpread` |
| Handler | `penManureZoneSpread` builds a zone plan from `penManureKgPerDay`; `applyPenManureZoneSpread` commits nutrients to fields; `predationIntroductionMultiplier` raises disease introduction from uncollected carcasses. | `src/farmbench/engine/grazing.ts#penManureZoneSpread`; `src/farmbench/engine/crop-zone-commit.ts#applyPenManureZoneSpread`; `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` |
| Engine mutation | `advanceHerdDisease` takes a per-herd `introductionMultiplier`, so barn hygiene/deadstock can raise another herd's hazard; `recordViolation` posts compliance liability on manure/filing breach. | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/compliance.ts#recordViolation`, `#INSPECTION_FINE_CENTS` |
| Scheduler/Night caller | `createLivestockSystem.run` advances each herd independently; `advancePredationNight` runs through `createLaborSystem`; `applyPenManureZoneSpread` runs from zoned crop-commit at Night. | `src/farmbench/engine/livestock.ts#createLivestockSystem`; `src/farmbench/engine/labor-system.ts#createLaborSystem`; `src/farmbench/engine/crop-zone-commit.ts#applyPenManureZoneSpread` |
| Persisted state | `HerdState.disease`, `predation` hygiene counters, field zone nutrient records, `buyerStanding`/neighbour standing in extended systems. | `src/farmbench/engine/state/herd-state.ts#HerdState`, `#HerdPredationState` |
| Observation/alert | `predationAlerts` and `apiaryAlerts`-style domain alerts feed `buildObservation`; `recordViolation` appears in notices. | `src/farmbench/engine/predation.ts#predationAlerts`; `src/farmbench/engine/observe-views.ts#buildObservationTail`; `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Manure hauling via `manureHandlingEconomics`, `checkBarnHygiene` and `chooseDisposalMethod` are paid and bounded. | `src/farmbench/engine/grazing.ts#manureHandlingEconomics`; `src/farmbench/engine/predation.ts#checkBarnHygiene`, `#chooseDisposalMethod` |
| Buyer/disposal gate | `livestockSaleGate` spreads a refused lot's withdrawal/quarantine truth to every seller; `processorDeliveryAcceptance` applies the same welfare floor. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#DELIVERY_WELFARE_FLOOR` |
| Ledger/NAV settlement | `postLedgerEntry` posts manure hauling and compliance fines; `computeNav` includes neighbour standing and environmental adjustments. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown` |

MISSING — direct pen-to-pen SEIR contagion through shared workers/water: `advanceAnimalsSeir` deliberately uses only a pen's own pressure, so a clean pen cannot be infected by a neighbour; the only cross-pen coupling is the optional `introductionMultiplier` from barn hygiene/deadstock. Recorded as finding SW-02.

Verdict: Partially functional
Evidence class: source-verified
