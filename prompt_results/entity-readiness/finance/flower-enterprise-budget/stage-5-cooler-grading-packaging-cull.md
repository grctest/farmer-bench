# Stage 5 — Cooler, grading, packaging and cull costs

**Stage verdict:** Partially functional. Cooler gating, nightly operating cost, packaging cost and paid disposal are all live and observable; but the cooler build is re-expensed every year (FBE-03), cost readers are not year-scoped (FBE-02), and auto-culled leftovers keep a stale `valueCents` with no disposal cost posted (FBE-07).

**Persona:** seed `1`, default ruleset, standard opening scenario, 365-day horizon. Runtime not re-probed.

## End-to-end trace

- **Public tool/action & schema:** `build_structure` (`structures.ts`) with `flower_cooler` branch driven by `FLOWER_COOLER_BUILD_SPEC`; `manage_storage action=hold_flowers` (`storage.ts#holdFlowers`) stamps holding setpoints/structure id and ignores caller temperature/humidity/grade/price; `process` value-added tool (`packaged=true`); `sell_direct` cull channel and disposal tool (e.g. `value-added-processing.ts` registry / `market-channels.ts` remove cull lots).
- **Registration/availability:** holding requires a serviceable cooler (`flowerCoolingGate` → `COOLING_REQUIRED` with `build_structure`/`repair_structure` hint) and capacity (`flowerCoolerCapacityGate` → `COOLER_FULL`).
- **Handler:** `buildFlowerCoolerStructure` posts the 400,000c build and creates the structure + infrastructure asset; `postFlowerCoolerOperatingCost` posts nightly energy/handling cost (utilities/storage debit, cash credit) with a once-key per structure/year/day; `processValueAddedBatch` computes `packagingCostCents = consumedKg × PACKAGING_COST_CENTS_PER_KG` when `packaged`, stores it in `batch.packagingState.costCents` and posts it (inventory debit, cash credit, memo `[batchId]`); `disposeFlowerLot` posts `losses` debit / `cash` credit at 25 c/bunch.
- **Engine mutation:** holding stamps `holdingTempC`/`holdingRhPct` and `storageStructureId` onto the lot; Night decay (`flower-quality.ts#advanceFlowerQuality`) downgrades quality; `flowerLotHoldingFailed` forces cull at an unserviceable cooler; `settledLotPriceCents(discount 0.65 for cull)` prices cull.
- **Scheduler/Night:** `market-system.ts:551` calls `postFlowerCoolerOperatingCost` every Night; `advanceFlowerEnterpriseNight` publishes expiry/settlement notices.
- **Persisted state/invariants:** structures, infrastructure assets, `valueAdded.batches[].packagingState`, ledger postings; `assertExtendedSubSeams` validates flower seams but does not year-scope cost readers.
- **Observation/alert:** `flowerEnterpriseBudget.coolerCents`/`packingCents`/`cullLossCents` with posting ids; `flowerEnterpriseObservation.cullSharePct`, `gradeLadder`, `enablingTools: ['manage_storage action=hold_flowers','sell_direct']`.
- **Ledger/NAV settlement:** cooler build capitalised in `structures` + infrastructure asset; operating/packaging/disposal cash credits reduce cash; NAV counts the cooler (see stage 8, FBE-10). `coolerCostCents` includes the build and all years (FBE-03); leftover cull lot keeps original value (FBE-07).
- **Exact source symbols:** `infrastructure-assets.ts#flowerCoolingGate/#flowerCoolerCapacityGate/#buildFlowerCoolerStructure/#flowerCoolerOperatingCostCents/#postFlowerCoolerOperatingCost/#flowerCoolerStructures`, `value-added-processing.ts#processValueAddedBatch:1025-1105`, `flower-enterprise.ts#disposeFlowerLot/#coolerPostings/#coolerCostCents/#packingPostings/#cullLossPostings`, `market-system.ts:549-551`, `grade-discounts.ts#GRADE_DISCOUNTS`, `storage.ts#holdFlowers`.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Cooler gates holding and capacity with specific codes | `infrastructure-assets.ts#flowerCoolingGate/#flowerCoolerCapacityGate` | source-verified |
| Nightly cooler cost posted once per structure/year/day | `postFlowerCoolerOperatingCost`, `market-system.ts:551` | source-verified |
| Packaging cost derived from persisted batch, posted | `processValueAddedBatch:1025-1105` | source-verified |
| Cull priced at 0.65 haircut; disposal costs cash | `grade-discounts.ts`, `disposeFlowerLot` | source-verified |
| Warm-held/downgraded lot reduces grade → revenue | `flower-quality.ts#advanceFlowerQuality`, `settledLotPriceCents` | source-verified |
| Build expensed in every year's margin | `flower-enterprise.ts#coolerPostings/#coolerCostCents` | source-verified (FBE-03) |
| Auto-culled leftover retains stale valueCents, no disposal posting | `settleFloristDemand:583-613` | source-verified (FBE-07) |

**Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ · Settled ✗ for margin (FBE-03/FBE-07) · Repeatable ✗ for a clean second-season margin.
