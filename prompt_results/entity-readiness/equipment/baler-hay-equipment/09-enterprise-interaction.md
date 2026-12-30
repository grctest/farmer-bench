# 9. Interaction with the forage enterprise it serves

## Scope

Prove the bale→feed loop: `bale_forage`/`bale_straw` work order → persisted bale lots → storage → feed value or sale, with the 15–18% safe band and 20–30% cut moisture governing quality; wet-bale combustion/quality dock at Night; `storageCapacityAvailable` gates; the custom-hire contractor as a reachable alternative with a cost.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Windrow → hay lot + provenance row | `src/farmbench/engine/forage.ts#baleForage` (1054) mints a `FORAGE-*` lot and a `hay` `inventory` row in one id seam | source-verified | Pass |
| Bale quality reflects moisture/quality/condition | `baleForage` `settledQuality`, `moistureFactor`, `foragePriceFactor`, `hayGrade`; `forageBaleQualityFactor` from settled condition | source-verified | Pass |
| Straw baling → `straw-bedding` | `src/farmbench/engine/crop-operations.ts` (2363) `bale_straw` consumes 85% of residue into a `straw-bedding` lot | source-verified | Pass |
| Hay consumed by feed/ration paths | `availableForageKg`, `forageCoverDays`, `forageBudgetClosure`; ordinary `hay` inventory | source-verified | Pass |
| Storage capacity gates the bale | `baleForage` → `storageCapacityAvailable` (925) → `STORAGE_FULL` with `nextStorage`/`enablingTool` | source-verified | Pass |
| Wet bale combustion / spoilage at Night | `advanceForageNight` (799) combustion draw + spoilage + quality dock | source-verified | Pass |
| Wet bale sale refusal | `forageLotSaleBlockReason` (320) + `haySiloHeatingRisk` (304) in `markets.ts` (1248) | source-verified | Pass |
| Custom-hire baling is a real alternative | `hire_contractor` service `baling` is recorded-only (no bale lot) | source-verified | **Fail — F-BAL-01** |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `manage_forage` (`schedule` mow/rake/bale, `test`, `budget`, `status`), `sell_forage`, `hire_contractor` (`service: baling`), `get_observation`. |
| Registration / availability | `forageToolEntries` (24.85); `hireContractorToolEntry`; `sell_forage` in markets. |
| Handler | `manage_forage schedule op=bale_forage` → work order; completion → `applyFieldOperationCompletion` → `applyForageWorkOrderCompletion` → `baleForage`. |
| Engine mutation | `baleForage` sets the windrow `baled`, adds `ForageLotRecord` + `inventory` hay row, deducts storage cost, stamps `combustionRiskPct` from moisture. |
| Scheduler / Night caller | `createSchedulerSystem` completion; `createLaborSystem` `advanceForageNight` combustion/spoilage; `applyForageBudgetClosure`. |
| Persisted state & invariants | `extendedSystems.forage.lots`, `state.inventory`, `umbrella` seams; `assertForageState` validates. |
| Observation / alert | `manage_forage status` lots with `combustionRiskPct`, `availableKg`, `coverDays`, `budgetClosure`, `alerts`; `get_observation` forage lots + windrows. |
| Ledger / NAV settlement | `losses` debit on combustion/spoilage; storage `cost` debit; `scoreFarmRun` inventory NAV; `sell_forage` cash. |
| Exact source symbol(s) | `src/farmbench/engine/forage.ts#baleForage`, `#advanceForageNight`, `#applyForageWorkOrderCompletion`, `#availableForageKg`, `#forageCoverDays`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`; `src/farmbench/tools/registry/machinery/hire-contractor.ts`. |

## Detail

- **Loop is real** — the bale lot is an ordinary `hay` inventory row tied one-to-one with a provenance lot; compaction of the lot gives feed value and store/sale options.
- **Moisture governs** — 15–18% safe band drives the price factor; >18% & <22% carries a nightly combustion draw; ≥22% is refused at baling and blocked at sale.
- **Contractor gap** — the `baling` service exists and charges, but is recorded-only (F-BAL-01). An agent cannot use a contractor in place of owning a baler.

## Stage status

**Partially functional (source-verified).** The bale→feed/sale loop is live end to end; the custom-hire baling alternative is decorative (F-BAL-01, High). No runtime probe.
