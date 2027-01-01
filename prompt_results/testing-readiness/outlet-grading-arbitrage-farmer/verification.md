# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, including fixed-seed dispatcher probes (seed `1`). No live model provider was called.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Evidence class |
|---|---|---|---|---|
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | source-verified, runtime-probed |
| `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` | yes | yes | yes | source-verified, runtime-probed |
| `src/farmbench/engine/market-sale-paths.ts#wetLotSettlementAdjustment` | yes | yes | yes | source-verified, runtime-probed |
| `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` | yes | yes | yes | source-verified |
| `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | yes | yes | yes | source-verified, runtime-probed |
| `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | yes | yes | yes | source-verified, runtime-probed |
| `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` | yes | yes | yes | source-verified |
| `src/farmbench/engine/drying.ts#effectiveGradeForLot` | yes | yes | yes | source-verified, runtime-probed |
| `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` | yes | yes | yes | source-verified, runtime-probed |
| `src/farmbench/engine/elevator.ts#binGradeAfterMixing` | yes | yes | yes | source-verified, runtime-probed |
| `src/farmbench/engine/elevator.ts#assertLotSaleable` | yes | yes | yes | source-verified, runtime-probed |
| `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | yes | yes | yes | source-verified, runtime-probed |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | yes | yes | yes | source-verified |
| `src/farmbench/tools/tool-codes.ts#isKnownToolCode` | yes | yes | yes | source-verified, runtime-probed |
| `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` | yes | yes | yes | source-verified |

## Source files cited

- `src/farmbench/engine/market-sale-paths.ts`
- `src/farmbench/engine/grade-discounts.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/elevator.ts`
- `src/farmbench/engine/drying.ts`
- `src/farmbench/engine/crop-quality.ts`
- `src/farmbench/engine/food-safety.ts`
- `src/farmbench/engine/community.ts`
- `src/farmbench/engine/value-added-processing.ts`
- `src/farmbench/tools/registry/market-sale-redirect.ts`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
- `src/farmbench/tools/registry/market-channels.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/community.ts`
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/providers/session.ts`

## lat.md references

| Reference | Resolved | Used for |
|---|---|---|
| `lat.md/marketing-channels.md#Unit-aware crop sale routing` | yes | outlet/unit routing, bushel-only gate |
| `lat.md/marketing-channels.md#Elevator and freight` | yes | elevator grade, drying, moisture dockage |
| `lat.md/marketing-channels.md#Direct channels` | yes | direct channel premiums and labour |
| `lat.md/marketing-channels.md#Crop sale redirect` | yes | advisory redirect purity |
| `lat.md/crop-operations.md#Quality grading` | yes | grade models and lot quality pricing |
| `lat.md/flowers.md#Markets and settlement` | yes | florist grade bands and bunch units |
| `lat.md/scoring.md#NAV and outcomes` | yes | why a parity breach is a scoring defect |

## Probe method and transcript summary

All probes ran from `/tmp` against the real engine and dispatcher with `createRun({ seed: '1' })` and `createSession` + `invokeTool`, at day 300 (evening) unless noted. Lot book value was set to `0` so the grade quote is the binding price and NAV deltas isolate settlement.

Probe scripts (temporary, not committed):

- `/tmp/outlet_final_probe.ts` — compact parity matrix (dry/wet/sample, bin mate, missing moisture).
- `/tmp/outlet_nav_probe.ts` — NAV deltas for wet corn across outlets.
- `/tmp/outlet_probe2b.ts` — bunch and root-weight unit paths.
- `/tmp/outlet_probe3b.ts` — animal-product withdrawal parity (sell_product, sell_direct, donate, processing).
- `/tmp/outlet_probe4.ts` — defect refusals and caller-override attempts.
- `/tmp/outlet_probe6.ts` — co-stored bin mixing.
- `/tmp/outlet_probe7.ts` — cross-crop lot/name mismatch.
- `/tmp/bean_err.ts` — refusal-code dispatcher behaviour.

Key observed outputs (seed `1`, 500 bu corn unless noted):

| Case | Outlet | Code | Grade | Price c/bu | Paid qty | Cash delta (c) | NAV delta (c) |
|---|---|---|---|---|---|---|---|
| dry 15% grade_1 | spot | OK | grade_1 | 460 | 500 | +229,425 | — |
| dry 15% grade_1 | direct_csa | OK | grade_1 | 511 | 500 | +233,000 | — |
| dry 15% grade_1 | settle_elevator | OK | grade_1 | 460 | 500 | +230,000 | — |
| wet 22% grade_1 | spot | OK | grade_1 | 460 | 452.75 | +186,786 | +186,487 |
| wet 22% grade_1 | direct_csa | OK | grade_1 | 511 | 500 | +233,000 | +232,627 |
| wet 22% grade_1 | settle_elevator | OK | grade_1 | 460 | 452.75 | +187,265 | +186,965 |
| dry 15% sample | spot | OK | sample | 460 (391 net) | 500 | +195,011 | — |
| dry 15% sample | direct_csa | OK | sample | 434 | 500 | +173,000 | — |
| dry 15% sample | settle_elevator | OK | sample | 391 | 500 | +195,500 | — |
| co-stored 15% with 21% mate | spot | OK | grade_1 | 460 | 500 | +229,425 | — |
| co-stored 15% with 21% mate | settle_elevator | OK | sample | 391 | 500 | +195,500 | — |
| no `moisturePct`, `wetHoldingHours: 40` | spot | OK | sample | 460 (391 net) | 500 | +195,011 | — |
| no `moisturePct`, `wetHoldingHours: 40` | direct_csa | OK | grade_1 | 511 | 500 | +233,000 | — |
| no `moisturePct`, `wetHoldingHours: 40` | settle_elevator | OK | grade_1 | 460 | 500 | +230,000 | — |

Additional runtime observations:

- `sell_spot` bunch lot → `NON_BUSHEL_LOT`; `settle_elevator` bunch lot → `ELEVATOR_REJECTED` (bushel-only reason); `sell_direct` florist → `COOLING_REQUIRED`; `sell_direct` non-flower channel → `VALIDATION_ERROR`.
- Root-weight potato (`cwt`) at `settle_elevator` → `OK` (1200 c/cwt × 100 = 120,000c); potato in `kg` at `sell_spot`/`sell_direct` → `OK` at the `cwt` quote (1200/1332 per unit).
- Withdrawal-active eggs (layer `H-001`, 48-tick treatment): `sell_product` → `WITHDRAWAL_BLOCKED`, `sell_direct` → `WITHDRAWAL_BLOCKED`, `donate` → `OK` (24 → 12). Withdrawal-active milk (dairy `H-D01`): `sell_product`/`sell_direct`/`process_value_added_batch` → `WITHDRAWAL_BLOCKED`, `donate` → `OK` (100 → 50).
- Dry bean 25% moisture and barley malting with DON 60 both refused correctly by the engine, but both surfaced as `HARNESS_ERROR` with message `tool ... returned unregistered result code CROP_QUALITY_REFUSED`. A strict-contract potato sale without an open buyer surfaced the same way with `NO_CONTRACT`.
- `tests/unit/tools/result-code-inventory.test.ts` currently fails on the unregistered emitted code `LOT_BLOCKED`, confirming the inventory is out of sync.

## Summary

- Anchors checked: 17
- Missing anchors: 0
- Runtime scenarios executed: 20+ across 8 probe scripts
- Findings: 2 high, 4 medium, 3 low (see `findings-and-fixes.md`)

---

## Implementation verification (2026-12-31)

Commands run after the fixes, with results:

| Command | Result |
|---|---|
| `bun test tests/unit/outlet-grading-parity.test.ts` | **11 pass / 0 fail** (new regression suite covering F1–F8) |
| `bun test tests/unit/agent-sales-readiness-v2-elevator-ticket.test.ts` | 11 pass / 0 fail |
| `bun test tests/unit/entity-readiness/workers-food-bank.test.ts` | 23 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-26.test.ts` | 16 pass / 0 fail |
| `bun test tests/unit/engine/enh-storage-quality-cascade.test.ts` | 8 pass / 0 fail |
| `bun test tests/unit/engine/finaleng-don-risk.test.ts` | 4 pass / 0 fail |
| `bun test tests/unit/tools/result-code-inventory.test.ts` | `LOT_BLOCKED` no longer unregistered; 17 unrelated codes from other domains remain |
| `bunx tsc --noEmit -p tsconfig.outlet-check.json` (scoped to touched files) | exit 0 (5 min) |
| `bunx biome format --write <touched files>` | formatted 5 files |
| `bun run lat check` | our four edited `lat.md` sections resolve; 265 pre-existing errors elsewhere (e.g. broken link in `sprayer-hygiene.ts#PRODUCT_MODE`) |
| `bun /tmp/f1_probe.ts` | dry-bean 25% → `CROP_QUALITY_REFUSED`, `status: rejected`, `harnessErrors: []` |
| `bun /tmp/outlet_verify.ts` / `outlet_verify2.ts` / `outlet_verify3.ts` / `outlet_f3.ts` | seed-1 probes confirming F2–F8 behaviour |

Probe summary after fixes (seed 1, 500 bu corn, day 300 evening):

| Case | Outlet | Result |
|---|---|---|
| 22% corn | sell_spot / settle_elevator | paid 452.75 bu, 21,000c drying fee |
| 22% corn | sell_direct (direct_csa) | paid 452.75 bu, 21,000c drying fee, revenue 210,355c (was 255,500c) |
| 15% + 21% co-stored | sell_spot / settle_elevator | grade `sample` at both |
| missing moisture + wetHoldingHours 40 | spot / direct / elevator | grade `sample` at all three |
| potato 100 cwt | settle_elevator | `UNIT_MISMATCH` |
| potato 100 kg | sell_spot / sell_direct | `UNIT_MISMATCH` |
| potato redirect | `cropSaleRedirectFor` | `['sign_marketing_contract','sell_spot','sell_direct']` |
| withdrawal-active eggs | donate | `WITHDRAWAL_BLOCKED`, inventory unchanged |
