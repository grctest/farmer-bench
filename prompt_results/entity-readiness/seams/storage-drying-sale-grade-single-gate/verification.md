# Verification record: storage → drying → sale-grade single gate

## What was checked and how

- **Method:** source-first static audit of the current codebase. No `bun test`, no full check chain, no live model provider. **No fixed-seed dispatcher probe was run** (the optional probe was not authorized); runtime behavior was **not re-probed**.
- **Evidence frame (recorded, not executed):** seed 1, `standard` ruleset, default opening scenario, 365-day horizon (4 phases/day, 1,460 ticks). No seed's published profitability was used to establish or refute any seam claim.
- **Labels:** **source-verified** for every current statement; **historical** only for the two prior-audit caveats that were re-checked (both still open). No **runtime-probed** or **committed-artifact** claim is made. Committed artifacts are dated evidence, not proof of today's behavior; this audit relied on current source.
- **Design docs read first:** all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), with focus on `crops.md#Crop quality and rotation memory`, `marketing-channels.md#Elevator and freight`, `crops.md#Yield and harvest`, `invariants.md`; plus root `README.md` and `CHANGELOG.md`. `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` were used as the implementation map. `plans/` and `deferred/` were not consulted for status.

## Source files inspected (current)

| File | Symbols / lines verified |
|---|---|
| `src/farmbench/engine/drying.ts` | `#dryGrainLot` (`:788-909`), `#effectiveGradeForLot` (`:1382-1473`), `#dryerBatchOnceKey` (`:93`), `#planDryerBatch` (`:1095`), `#recordFinishedDryingBatch` (`:309`) |
| `src/farmbench/engine/storage-logistics.ts` | `#binMixingDecision` (`:1168-1211`), `#binMixingSpoilageShare` (`:1217`) |
| `src/farmbench/engine/crop-quality.ts` | `#advanceStoredCropQuality` (`:1264-1613`), `#publishedTestWeightBandForCrop` (`:2669`), `#harvestGradeForCrop` (`:2738`) |
| `src/farmbench/engine/market-system.ts` | Night storage/heating pass (`:590-769`), `applyCoStoredRiskIndexesNight` (`:755`) |
| `src/farmbench/engine/agronomy.ts` | Night caller of `advanceStoredCropQuality` (`:2194-2201`) |
| `src/farmbench/engine/elevator.ts` | `#assertLotSaleable` (`:446-504`), `#buildSettlementTicket` (`:922-999`), `#elevatorSettlementTicketId` (`:1215`), `#persistElevatorSettlement` (`:1237`) |
| `src/farmbench/engine/market-sale-paths.ts` | `#settledLotPriceCents` (`:476-587`), `#gradeDiscountFromPriceCents` (`:384`), `#lotQualityPricingInputs` (`:185-232`) |
| `src/farmbench/engine/food-safety.ts` | `#lotGradeHoldQuarantineBlock` (`:590-625`), `#lotConsumptionBlock` (`:892-908`), `#UNSOUND_LOT_GRADES` (`:530`) |
| `src/farmbench/engine/grade-discounts.ts` | `GRADE_DISCOUNTS` (`:15-67`) |
| `src/farmbench/engine/scoring.ts` | `#computeNav` (`:1032`), `collectRawSums` inventory bucket (`:771-779`) |
| `src/farmbench/engine/lender.ts` | `#warehouseReceiptKey` (`:164`), `#recordWarehouseReceipt` (`:178-199`) |
| `src/farmbench/tools/registry/storage.ts` | `#storageToolEntries` (`:2348`, `:2410`), `enter_bin` (`:2382`, `:2665-2686`), dry/aerate (`:1310`, `:1485`, `:1563-1630`, `:2112`) |
| `src/farmbench/tools/registry/markets-specialty.ts` | `#settle_specialty_contract` (`:807-1299`), gate at `:928`, grade reads at `:1124`/`:1256`, pricing at `:1266` |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts` | hold gate via `lotConsumptionBlock` (`:149-152`, `:431`), drying fee (`:531-556`) |
| `src/farmbench/tools/registry/market-channels.ts` | `#effectiveGradeForLot` wrapper (`:187`), `lotGradeHoldQuarantineBlock` (`:251`) |
| `src/farmbench/tools/registry/logistics.ts` | elevator path (`:1406`, `:1636-1663`, `:1741-1765`, `:1930`, `:1995-2001`, `:2114-2116`) |
| `src/farmbench/engine/markets.ts` | `sellSpotLot` grade (`:865`), Night sample gate (`:1037`) |

## Verification of each seam-specific stage

1. **Bin truth — fully functional (source-verified).** `binMixingDecision` derives spread from persisted resident and incoming lot moisture; live caller passes no caller moisture (`storage.ts:2680-2686`).
2. **Storage decay — fully functional (source-verified).** `advanceStoredCropQuality` regrades at Night via `agronomy.ts:2196`; co-storage risk indexes and grades refresh Nightly (`market-system.ts:755`). Grain temperature is a persisted bin-entry input that drives the Night heating decision, not a field rewritten by that function (noted nuance).
3. **Drying authority — fully functional (source-verified).** `dryGrainLot` charges once per batch (`dryerBatchOnceKey`), writes a bounded moisture reduction, resets loss/wet clock, and persists `dryingFeePaidCents`.
4. **Single grade gate — partially functional (source-verified).** Four outlets consume `effectiveGradeForLot` and the hold gate; `settle_specialty_contract` consumes neither. **F-01 open.**
5. **Settlement — partially functional (source-verified).** `buildSettlementTicket` and `elevatorSettlementTicketId` are state-derived and once-only; NAV counts the lot once. The drying-fee credit is elevator-only. **F-02 open**, **F-01 shared**.

## Resolved-since-prior-audit checks

Re-verified from current source and **not** reported as open: `recordWarehouseReceipt`/`warehouseReceiptKey`, `binMixingDecision` lot-derived spread, `dryGrainLot` once-charge/bounded reduction, `advanceStoredCropQuality` Night regrade, and `publishedTestWeightBandForCrop` test-weight authority. Both carried-over caveats (F-01 High, F-02 Medium) were re-checked and remain open.

## Limits

- No 365-day run, dispatcher probe or test command was executed; repeatability and economics are argued from source arithmetic, not runtime.
- The specialty bypass and the elevator-only drying credit were established by reading current handlers and helpers, not by dispatching a sale.
- Source-only audit can establish these defects; it cannot claim that any dispatcher path succeeds at runtime.
