# Stage 6: Decay-to-price

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_direct`, `sell_spot` and `settle_florist_demand` are provider-visible market tools |
| Reachable | PASS | phase `M/A/E`; unit and grade gates admit bunch lots only to florist/cull channels |
| Executed | PASS | `settledLotPriceCents` is the shared price authority with state-derived inputs |
| Effective | PASS | `GRADE_DISCOUNTS` 0 / 0.08 / 0.22 / 0.65 for florist_a/b/c/cull |
| Observable and recoverable | PASS | `flowerEnterpriseObservation#gradeLadder` publishes the haircuts |
| Settled and durable | PASS | one cash/crop-sales posting via the sale handler, caller prices ignored |
| Repeatable and economical | NOT VERIFIED | no fixed-seed sale sequence was executed |

## Trace

- **Grade table:** `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` (lines ~367–368) aliases the canonical `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `DEFAULT_GRADE_DISCOUNT` floors unknown grades. `src/farmbench/engine/flower-quality.ts#FLOWER_GRADES` is the ordered ladder.
- **Persisted grade authority:** `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade` (lines ~169–200) uses `persistedFlowerSaleGrade(lot)` — the Night-decayed `lot.grade` or `storageQuality.flowerQuality.grade` — and never a caller grade label; `gradeAccepted` refuses cull lots at non-cull channels (line ~672), so a cull lot cannot be sold as florist_a.
- **Price authority:** `settledLotPriceCents` (`market-sale-paths.ts#476`) combines `channelPrice` from `directSalePriceCents`, `lotQualityPricingInputs(lot, …)` and the decoded grade; caller `priceCents` keys are in the ignored-argument policy and echoed. `florist_direct` carries an 18 % premium and 2,400 bunches/day; `flower_cull` pays −60 % and accepts cull only (committed catalog rows reported in `lat.md/flowers.md`).
- **Every outlet:** `sell_direct`/`sell_spot` use the same grade reader; `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` uses `persistedFlowerSaleGrade` and floors to cull when `flowerLotHoldingFailed` (line ~524). `bushelOnlyLotBlock`/`NON_BUSHEL_LOT` reject bunch lots on elevator/futures/drying paths (`lat.md/marketing-channels.md#Unit-aware crop sale routing`).
- **Economics:** a cool-held florist_a bunch retains price × (1−0); a warm-held b/c/cull lot loses 8 % / 22 % / 65 % at the same buyer. The chain from persisted grade to cash is source-verified; actual profit is not probed.
- **Gate defect outside this stage:** both sale paths can accept unstored bunches (FC3-UNHELD-BUNCH-SALE, stage 8); the gate does not change *how* a lot is priced once accepted.

## Entity-specific checks

- `settledLotPriceCents` consumes decayed grade: **yes** (source-verified).
- `GRADE_DISCOUNTS` covers florist grades: **yes** (source-verified).
- Caller cannot override grade/price: **yes** (source-verified).
- Cull not sold as a: **yes** (source-verified).

## Findings

- No stage-specific finding. Cross-stage dependencies: FC3-UNHELD-BUNCH-SALE (High), FC3-COOLER-CODES-UNREGISTERED (Critical).

Back to the [pack index](README.md).
