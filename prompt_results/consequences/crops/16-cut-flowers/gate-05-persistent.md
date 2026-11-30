# Gate 5 — Persistent

Material cut-flower effects must survive the next tick, phase and crop-year boundary for their documented duration, without silent disappearance.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `advance_one_day`/`end_day`, `plant_field`, `hold_flowers`, `settle_florist_demand`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry/clock.ts#clockToolEntries` |
| Registration/availability predicate | Clock tools advance the run; Night domain passes run automatically at phase close. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/facade.ts#endPhase` |
| Handler | `advanceStoredCropQuality` writes `lastFlowerDecayOrdinal`; `advanceFieldCrop` normalizes the cut cycle at day 365. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/crop-completion.ts#advanceFieldCrop` |
| Engine mutation | Grade/vase loss persists on the lot; cull relabel persists; settlement key persists. | `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`, `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` |
| Scheduler/Night caller | Night runs decay once per ordinal and cooler-energy memo; no full reset at Night close. | `src/farmbench/engine/crop-quality.ts:1080`, `src/farmbench/engine/infrastructure-assets.ts` |
| Persisted state | `flowerCutting.cutsThisYear`, `storageQuality.flowerQuality`, `storageLossPct`, `flowerDemand.settlements`, `structures` cooler condition. | `src/farmbench/engine/flower-contract.ts#FlowerCuttingState`, `src/farmbench/engine/state/storage-state.ts` |
| Observation/alert | `get_storage_status` reports grade and vase life; flower budget reports settled bunches by year. | `src/farmbench/tools/registry/observability.ts`, `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` |
| Recovery action | Only a new in-window cut or paid cooler work can change persisted state; decay cannot be undone by a caller label. | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `src/farmbench/tools/registry/storage.ts#holdFlowers` |
| Buyer/disposal gate | `ALREADY_SETTLED` key `${yearIndex}:${cropId}:${day}` survives retries and replays. | `src/farmbench/engine/flower-enterprise.ts:225` |
| Ledger/NAV settlement | Ledger postings and NAV value read persisted lot/structure state at snapshot time. | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

At 365/730 days: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` keeps `storageLossPct = max(targetLoss, previousLoss)` with a 0.05 cap, so a downgrade never heals; `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` stores settlement records with `yearIndex` and `day`, so repeat settlement is refused; cull relabeling in `:268` is a persisted `grade: 'cull'` stamp with `damagePct: 100`.

**Partial — documented counter renewal:** `src/farmbench/engine/phenology.ts#flowerCutCycleForYear:304` zeroes `cutsThisYear` when `yearIndex > cycleStartYearIndex`, and `src/farmbench/engine/crop-completion.ts#advanceFieldCrop:1665` triggers it at day 365/night. This renews the annual allowance for a surviving stand; it does not reset grade, cull lots or demand history. It is a boundary reset of the counter itself, so a claim that "the cut counter is unchanged at rollover" is false. See F-CF-06.

**MISSING — no persisted frost/rotation state:** with no frost hardiness key and no `cut_flowers` host-group membership, there is no persisted frost-injury or cross-host pathogen stamp to carry across years; see F-CF-04 and F-CF-05.

Verdict: Partially functional. Evidence class: source-verified.
