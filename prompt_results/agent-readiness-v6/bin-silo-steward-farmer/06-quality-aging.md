# Stage 6 — Quality aging

**Goal:** trace `advanceStoredCropQuality`, grain aging, mixing dockage and elevator moisture disposition into settled grade/value, with one writer per quality path and correct root-weight conversions.
**Stage verdict:** **Fully functional.** Grain lots and root/forage/produce/flower lots have disjoint single writers; the Night pass resolves grade, shrink, mycotoxin and co-storage risk from persisted lot truth; the elevator applies moisture disposition and inspection dockage at settlement.

## Evidence matrix

| Gate | Public tool / action + schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | no direct tool; exposed through `get_storage_status` and `get_elevator_matrix`/settlement previews | — | Night + settlement helpers | grade/quantity/value writes | `createMarketSystem` night branch | lot `grade`, `valueCents`, `storageQuality.storageLossPct`, `lastMarketGradeAgeOrdinal` | `get_storage_status` risk readout; grade shown in sale tickets | `storage` / `heating` loss posts | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; `src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight` | source-verified |
| Reachable | grain lots with a stored record and stored day age nightly; root lots age only via `advanceStoredCropQuality` | — | — | — | Night after grades age | storage record required | — | — | `crop-quality.ts:1264-1433`; `market-system.ts:215-262` | source-verified |
| Executed | `grainGradeAfterAging` is a no-op when `storageQuality.storageLossPct` is set; `ageStoredGrainGradesNight` is the single writer keyed by `lastMarketGradeAgeOrdinal` | — | one write per tick per lot | — | `createMarketSystem:703-751` | no double grade write | — | loss posted once | `markets.ts#grainGradeAfterAging`; `market-system.ts#ageStoredGrainGradesNight` | source-verified |
| Effective | mixing dockage via `binMixingDecision`/`binMixingSpreadPct` → `settlementGradeAfterStorage`→`binGradeAfterMixing`; moisture disposition accept/dry/reject; inspection reveal can only downgrade | — | — | — | Night + settlement | persisted grade consumed by all outlets | `INSPECTION_DEFECT` notice | dockage posted to `marketing` | `elevator.ts#elevatorMoistureDisposition`, `#inspectionDefectReveal`, `#settlementGradeAfterStorage`; `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Observable / recoverable | `publishedTestWeightBandForCrop` + `settlementGradeCapForLot` cap sample grade from catalog bands and DON; `get_storage_status` discloses sample suspicion | — | — | — | — | — | enabling tool on wet lots (`manage_storage`) | — | `crop-quality.ts#publishedTestWeightBandForCrop`, `#settlementGradeCapForLot` | source-verified |
| Settled / durable | storage loss percent persisted on lot; NAV includes lot value | — | — | — | — | survives tick | — | — | `scoring.ts:771-779` | source-verified |
| Repeatable / economical | `lastMarketGradeAgeOrdinal` idempotency; root quantities quantized on shrink; `rootQuantityCwt` handles cwt/short tons | — | — | — | — | — | — | — | `crop-quality.ts:1264+`; `storage-logistics.ts#rootQuantityCwt` | source-verified |

## Full trace

- **Single-writer rule.** `crop-quality.ts#advanceStoredCropQuality` returns immediately for lots lacking `storability`/stored day (grain), and handles flower/forage/produce/root lots with disjoint decay curves and `last*DecayOrdinal`/`storageLossPct` stamps. Grain lots are handled by `market-system.ts#ageStoredGrainGradesNight`, keyed by `lastMarketGradeAgeOrdinal`; `grainGradeAfterAging` deliberately returns the grade unchanged when a storage record already carries `storageLossPct`, preventing a second nightly haircut. **source-verified.**
- **Night sequence** (`createMarketSystem`, `market-system.ts:518-775`): wet clocks advance every phase; at night the pass computes per-bin moisture/handling/quantity maps, resolves `prepMultiplier × failedStorageSpoilageFactor`, spreads mixing, computes one `grainNightShrinkLoss` plus an explicit heating loss, regrades with `grainGradeAfterAging`/`settlementGradeAfterStorage`, persists `storageLossPct`, stamps co-storage risk via `applyCoStoredRiskIndexesNight`, and posts `storage`/`heating` losses against `inventory`. **source-verified.**
- **Mixing dockage** is derived from persisted resident moisture/handling classes, not caller labels: `binMixingDecision` governs intake refusal and `binMixingSpreadPct`/`settlementGradeAfterStorage` govern settlement grade. **source-verified.**
- **Elevator moisture disposition** (`elevator.ts#elevatorMoistureDisposition`) returns accept/dry/reject from catalog gates; `inspectionDefectReveal` is a seeded draw whose only effect is a grade step down and dockage — never an upgrade. **source-verified.**
- **Test weight / sample grade** authority is `publishedTestWeightBandForCrop` (catalog band) and `settlementGradeCapForLot`; grade discounts come from the single `grade-discounts.ts` table aliased by `market-sale-paths.ts#GRADE_DISCOUNTS`. **source-verified.**
- No finding raised. No runtime probe was performed; the single-writer conclusion is derived from reading callers and stamps.

## Findings touched

None. See [findings-and-fixes.md](findings-and-fixes.md).
