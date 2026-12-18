# Stage 3 - No cash for cull

- **Lens:** does `settledLotPriceCents` return zero for an unquoted or unsellable cull grade, and does the dispatcher refuse the sale rather than posting phantom cash?
- **Fixed seed:** `--seed 1`, repeated on `--seed 2`
- **Probe commands:**
  - `cd /workspace/farmer-bench && bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts` (scenarios `cull_into_cull_channel`, `cull_into_florist_channel`, helper rows)
  - `.../probes/flower-probe4.ts` (seed 2 repeat)
  - `.../probes/flower-probe5.ts` (scenario `cull_channel_without_cooler`)
- **Observed ledger delta (seed 1):** cull to `flower_cull` -> `UNSOUND_LOT` (surfaced as `HARNESS_ERROR`), cash `0`, inventory unchanged. Cull to `florist_direct` -> `OK` with forced disposal, cash `-2,500`, whole `100`-bunch lot removed despite a 50-bunch request. Seed 2 reproduces both directions.
- **Verdict:** `works` on the cash invariant (no cull cash was ever paid); `dead/missing` on the cull outlet; `harness fault` on the refusal codes.

## Intent in the docs

`lat.md/enterprise-economics.md#Chains and sale paths` says `settledLotPriceCents` makes the engine quote authoritative: "a zero quote stays zero cash even if the lot carries a value or counterparty floor". `lat.md/flowers.md#Markets and settlement` says `flower_cull` "accepts only cull bunches" and pays `-60%`. `lat.md/marketing-channels.md#Unit-aware crop sale routing` says a bunch lot must be refused by bushel-only outlets with `NON_BUSHEL_LOT`.

## What the code does

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`: the zero-quote guard (lines 605-623) returns `priceCentsPerUnit: 0` with `UNSELLABLE_CROP` before any booked value is considered. The book-value cap (lines 681-709) takes `min(settledValue, gradeAdjustedMarketPrice)`.
- `#qualityAdjustedPriceCents` (line 397) applies the canonical haircut: cull = 0.65, so a cull lot with a positive quote still prices at 35% of it. `#gradeMultiplier` (line 744) returns 0.35 for `cull`, 0.95 for an unknown grade and **1 for `undefined`**.
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` resolves grade through `direct-channels.ts#channelAcceptsGrade`/`#isCullChannel` (cull only accepted by a cull channel), then runs `food-safety.ts#lotConsumptionBlock` for raw lots (lines 895-920).
- `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` contains `cull`; `#lotGradeHoldQuarantineBlock` returns `{ code: 'UNSOUND_LOT', enablingTool: 'sample_lot' }` for it.
- `src/farmbench/runner/dispatcher.ts` line 1575 rejects any code not in `src/farmbench/tools/tool-codes.ts#isKnownToolCode`, and `UNSOUND_LOT`, `QUALITY_REFUSED`, `COOLING_REQUIRED` and `NON_BUSHEL_LOT` are absent from `#TOOL_RESULT_CODES`.

## Probe evidence

| Scenario | Tool args | Result |
|---|---|---|
| `cull_into_cull_channel` (seed 1, seed 2) | `sell_direct{channel:'flower_cull', crop:'cut_flowers', quantity:50, lotId:cull lot}` | `HARNESS_ERROR` - "tool sell_direct returned unregistered result code UNSOUND_LOT"; cash 0; lot unchanged |
| `cull_channel_without_cooler` | same, no cooler built | `HARNESS_ERROR` - unregistered `COOLING_REQUIRED` (capital gate fires before the unsound refusal) |
| `cull_into_florist_channel` | `sell_direct{channel:'florist_direct', ...}` | `OK`, forced disposal, cash `-2,500`, lot removed |
| `settle_florist_demand_cull_only` (seed 1, seed 2) | `settle_florist_demand{cropId:'cut_flowers', quantity:100}` | `HARNESS_ERROR` - unregistered `QUALITY_REFUSED`; cash 0 |
| `evening_sell_spot_flower` | `sell_spot` on a flower lot in evening | `HARNESS_ERROR` - unregistered `NON_BUSHEL_LOT`; cash 0 |
| helper `cull@650` | `settledLotPriceCents({grade:'cull', market:650, value:65_000})` | `227` (35% of quote) - prices, does not zero |
| helper `cull@0+booked` | same with `market:0` | `0`, refusal `UNSELLABLE_CROP` - booked value cannot lift a zero quote |
| helper `unknown_florist_d@650` | unknown grade | `618` (5% default), `gradeMultiplier 0.95` |

## What works

- A zero market quote can never be lifted by a booked lot value, a caller mark or a counterparty floor.
- No probe produced positive cash from a cull lot. The cull exits are all non-positive: forced-sale disposal (`-25c/bunch`), donation disposal (`-25c/bunch`) and processing disposal (`-25c/bunch`).
- Sound bunches at florist grades settle at a positive, grade-adjusted price.

## What is broken or missing

1. **The cull outlet is structurally unreachable.** `flower_cull` is the only channel that accepts `cull`, but every cull lot is refused as `UNSOUND_LOT` before settlement. The catalog promises a sale and the shared gate forbids it - two owners disagree, and the agent pays a phase round for a harness error.
2. **Refusals are unregistered result codes.** `UNSOUND_LOT`, `QUALITY_REFUSED`, `COOLING_REQUIRED` and `NON_BUSHEL_LOT` are returned by live handlers but are not in `tool-codes.ts#TOOL_RESULT_CODES`, so `dispatcher.ts` turns a legitimate domain refusal into `HARNESS_ERROR` (`harness: true`). An agent cannot tell "this lot is cull" from a programming fault, and a harness fault may taint the attempt.
3. **The shared price authority will pay 35% for cull.** `settledLotPriceCents` is grade-generic: if any outlet ever reaches it with a cull lot and a positive quote (the `flower_cull` channel is exactly such a caller), it pays `0.35 x quote`. The only thing standing between cull and cash is the `UNSOUND` gate - one gate deep. This is a latent `mint defect`, not an observed one.
4. **Forced disposal ignores the requested quantity.** A 50-bunch request destroyed and charged for the whole 100-bunch lot (`disposedBunches: 100`, `costCents: 2500`).

## Fixes

- Register the four codes in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (and each tool's declared result codes), so the dispatcher classifies them as domain refusals.
- Decide the cull outlet: either remove `flower_cull` from `src/farmbench/catalog/data/markets/markets.json` and make paid disposal the only exit (consistent with this lens), or give it a dedicated disposal settlement that skips the human-consumption soundness check while keeping hold/quarantine/traceability.
- In `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, add a flower-aware zero guard: when `isFlowerLot`/flower grade is `cull` and the caller is not the registered disposal outlet, return zero with a named refusal. Do not rely on one downstream gate.
- Reorder `sell_direct` so a grade refusal is evaluated before the cooler/capital gate.
- In `disposeRefusedLotForForcedSale` / `disposeRefusedLotForDonation` / `disposeRefusedLotForProcessing`, dispose the requested quantity (or the whole lot only when no quantity was given) and report a distinct refusal code instead of `OK`.

## Symbols inspected

`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` · `#qualityAdjustedPriceCents` · `#gradeMultiplier` · `#GRADE_MULTIPLIERS` · `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` · `#DEFAULT_GRADE_DISCOUNT` · `src/farmbench/tools/registry/market-channels.ts#sell_direct` · `src/farmbench/engine/direct-channels.ts#CULL_GRADE` · `#channelAcceptsGrade` · `#isCullChannel` · `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` · `#lotGradeHoldQuarantineBlock` · `#lotConsumptionBlock` · `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` · `#isKnownToolCode` · `src/farmbench/runner/dispatcher.ts#invokeToolCore`
