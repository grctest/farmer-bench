# Stage 4 — Processing

## Intended behavior

`processHarvestLot` trims loss, charges labour/energy, and upgrades a lot's grade within daily capacity; `processValueAddedBatch` consumes a raw kg lot through `consumeInventoryQuantity`, charges labour/energy, and mints a graded finished lot valued from the finished-good sale register ([lat.md/crop-operations#Specialty post-harvest and protected cultivation](../../lat.md/crop-operations.md#specialty-post-harvest-and-protected-cultivation), [lat.md/crop-operations#Value-added processing](../../lat.md/crop-operations.md#value-added-processing)). Per-day capacity is shared across calls; finished lots carry a dated shelf life.

## What works now

- **Post-harvest lot zeroing is fixed (v2 N-2).** `src/farmbench/engine/postharvest.ts#processHarvestLot:228-247` now mints a separate `${lot.id}-GRADED` lot with `quantity: keptKg > 0` and leaves the raw lot at the unprocessed remainder. Seed-1 probe: `L-002` (2000 kg, 76,000c) → `L-002:0kg:0c` plus `L-002-GRADED:1940kg:86990c, grade A`, labour/energy 50,000c, premium 13,270c. The graded lot has positive quantity and a normal crop product id, so `sell_spot` can settle it (the probe's first sale attempt returned only `PHASE_NOT_ALLOWED` because it was still morning; `sell_spot` is phase E per `markets.ts:165`).
- **Value-added input matching is widened.** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:353-362` maps the source product through `rawInputProductId` and checks `inputAliases`, and `:178-187` converts `kg`/`lb`/`cwt` to kg. Withdrawal is checked at `:363-367` (`matchingWithdrawalActive`, partial fix for v2 F-10).
- **Partial-capacity processing is fixed (v2 F-11).** `:368-384` computes `batchKg = Math.min(sourceQuantityKg, remainingKg)` instead of rejecting oversized lots; `:405-410` consumes only the proportional slice via `consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:204-235`), and `:469-478` records per-line/per-day kg.
- **Finished-good valuation is fixed (v2 F-04).** `:397-404` computes `outputKg = Math.round(batchKg * yieldRatio * 100) / 100` and `outputValueCents = Math.round(profile.salePriceCentsPerKg * outputKg)`, so a conforming batch books at its realizable sale value rather than raw value per kg.
- The three tools (`process_harvest_lot`, `process_value_added_batch`, `get_value_added_status`) are registered with real schemas and fallback arg keys (stage 1).

## What is broken or missing now — F-13 (NEW, Critical)

**Fractional finished-lot quantities crash the dispatcher.** `outputKg` is rounded to two decimals (`value-added-processing.ts:397`) and written directly as the finished lot's `quantity` (`:452-460`). `assertStateInvariants` requires every inventory quantity to be a non-negative **safe integer** (`src/farmbench/engine/state/invariants.ts:886-889`, filter at `:949-951`, throw at `:955-961`), and it runs on every tick and phase close (`src/farmbench/engine/simulation.md` contract; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/facade.ts#endPhase`).

Seed-1 reproduction (probe `/tmp/opencode/probe-value-added-crash.ts`):

1. `borrow_operating_line {amountCents:5000000}` → OK.
2. `buy_livestock {species:'broiler', head:100}` → OK.
3. `process_livestock {herdId:'H-002', headCount:20, product:'meat-chicken'}` → OK, 88 lb lot (39.92 kg).
4. `build_processing_line {kind:'curing'}` → OK.
5. `process_value_added_batch {lineId, lotId}` → mints `VAL-LOT-VAL-curing-0-1-1-0-1-1` with `quantity: 28.74` kg.
6. The dispatcher's automatic `closePhaseAtRoundLimit` (and an explicit `end_phase`) then throws:

```
TypeError: state contains a negative or unsafe quantity:
  inventory.VAL-LOT-VAL-curing-0-1-1-0-1-1.quantity=28.74
  at assertNonNegative (src/farmbench/engine/state/invariants.ts:959)
  at runScheduler (src/farmbench/engine/scheduler/index.ts:681)
  at endPhase (src/farmbench/engine/facade.ts:281)
```

The same hazard has two more sites:

- `src/farmbench/engine/postharvest.ts#processHarvestLot:216,232`: `keptKg = quantityKg * (1 - trimLossPct)` is written as `gradedLot.quantity` with no integer rounding, so a non-round input lot (e.g. 2001 kg × 0.97 = 1940.97) produces the same crash. The probe's 2000 kg lot happened to yield 1940 exactly, which is why post-harvest appeared clean.
- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:405-410`: on a partial-capacity batch, `consumedUnits = source.quantity * batchKg / sourceQuantityKg` is fractional and `consumeInventoryQuantity` leaves a fractional remainder on the *source* lot, another invariant violation.

Because cheese (yield 0.11), butter (0.045), canning (0.9), freezing (0.97), and curing (0.72) all produce fractional kg from realistic raw lots, **every value-added batch is effectively unsafe**. The existing suite (`tests/unit/tools/wave-a-value-added.test.ts:113-225`) explicitly asserts fractional quantities (`toBeCloseTo(220 / LB_PER_KG, 2)` and finished-lot fractions) and does not assert invariants after a dispatcher phase close, so it does not catch this.

## Exact fixes

1. **Quantize before writing state.** In `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`:
   - compute `outputKg = Math.max(1, Math.round(batchKg * profile.yieldRatio))` (integer kg) at `:397`;
   - compute `consumedUnits = Math.round((source.quantity * batchKg) / sourceQuantityKg)` at `:405` and clamp to `source.quantity`;
   - write `processedKg` at `:422` as the corresponding integer/rounded value to keep the counter seam consistent.
   Recompute `outputValueCents` from the integer `outputKg` (`:404`) and keep the proportional value reduction in `consumeInventoryQuantity` consistent.
2. **Quantize post-harvest.** In `src/farmbench/engine/postharvest.ts#processHarvestLot:216`, use `const keptKg = Math.round(quantityKg * (1 - profile.trimLossPct))` and derive `remainingValue`/`premiumCents` from the integer quantities; likewise round `quantityKg` itself if a line is fed a fractional lot.
3. **Alternative policy decision:** if fractional kg lots are intended, relax `assertNonNegative` (`invariants.ts:886-889,949-951`) for explicitly kg-denominated inventory lots, pin a quantization rule, and update the canonical hash/golden baselines. This is a larger change; integer quantization is the local fix.
4. Add a dispatcher-level regression: buy broilers → `process_livestock` → build curing → `process_value_added_batch` → `end_phase` → `sell_product`, asserting no harness error and a positive cash delta. Add the same for a non-round post-harvest lot and a partial-capacity batch.
