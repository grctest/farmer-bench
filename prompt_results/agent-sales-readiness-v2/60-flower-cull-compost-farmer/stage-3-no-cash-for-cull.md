# Stage 3 — No cash for cull

## Scope

Does `settledLotPriceCents` return zero for an unquoted or unsellable cull grade, and
does the dispatcher refuse the sale rather than posting phantom cash?

## Status

**Mint defect (conditional) and dead cull outlet.** A zero quote yields zero with a named
refusal, but a quoted cull grade prices at 227 c (0.35 × 650), and the shared gate that
is supposed to refuse it reads only the stamped grade. A genuine `cull`-stamped lot is
refused with `UNSOUND_LOT` / `payableCents: 0` — but a cull *snapshot* under a sound
stamp settles cash on `flower_cull` (+7,950 c observed).

## Probe

- Seed: `--seed 1` (direction repeated on `--seed 2`).
- Commands:
  - `bun /tmp/flower_audit_probe.ts` (scenarios `sound_honest_seed1`,
    `cull_channel_after_cooler_seed1`)
  - `bun /tmp/flower_gate_probe.ts` (scenario `cull_channel_stale_sound_stamp_cull_snapshot`)
  - `bun /tmp/seed2_probe.ts`
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts`
    (helper cases; `cull@650`, `cull@0+booked`)
- Observed (seed 1):
  - `settledLotPriceCents({ quantity: 100, grade: "cull", marketPriceCentsPerUnit: 650, valueCents: 65000 })`
    → `priceCentsPerUnit: 227`, `gradeAdjustedMarketPriceCents: 227`,
    `gradeMultiplier: 0.35`, `qualityAdjusted: 227`.
  - `settledLotPriceCents` with `marketPriceCentsPerUnit: 0` and `valueCents: 65000`
    → `priceCentsPerUnit: 0`, `refusal: "UNSELLABLE_CROP"` (booked value ignored).
  - Genuine `cull` lot held in a cooler, `sell_direct` `channel: "flower_cull"`, 50
    bunches → `code: "UNSOUND_LOT"`, `enablingTool: "sample_lot"`, `payableCents: 0`,
    `disposalCostCents: 2500`; cash delta 0; inventory stays 100; standing unchanged.
  - Sound stamp + cull snapshot (`PROBE-G1`), same channel and cooler → `code: "OK"`,
    `priceCentsPerUnit: 159`, `revenueCents: 7,950`, cash `+7,950`, inventory 100→50.
  - `sell_direct` `channel: "florist_direct"` on a cull lot → `UNACCEPTED_GRADE` plus
    paid disposal: cash `-1,250`, inventory 100→50 (`25 c/bunch`).
  - `sell_spot` on a cull flower lot → `NON_BUSHEL_LOT` (bunch-only gate).
  - Seed 2: sound sale 553 c/bunch and `+24,650` sale cash; cull channel still
    `UNSOUND_LOT` with `payableCents: 0`.

## Source symbols inspected

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (645),
  `#qualityAdjustedPriceCents` (438), `#gradeMultiplier` (930),
  `#refusedSaleDisposal` (283)
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (18),
  `#DEFAULT_GRADE_DISCOUNT` (96)
- `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` (561),
  `#lotGradeHoldQuarantineBlock` (625), `#lotConsumptionBlock` (928)
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` (499; update at 935,
  settlement at 1305), `#disposeRefusedLotForForcedSale` (231)
- `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` (695)
- `src/farmbench/engine/market-sale-paths.ts#marketPriceForLot` (via `markets.ts:670`)
- `lat.md/flowers.md#Ornamental flower enterprise#Markets and settlement`

## What works

- A zero quote cannot be lifted by booked value or a caller mark: returns 0 with
  `UNSELLABLE_CROP`.
- A genuine cull-stamped lot cannot mint cash; the dispatcher refuses it.
- Caller price/grade aliases are ignored and echoed in `ignoredArgs`; no forged cash
  reaches the ledger.
- `gradeMultiplier` for an unknown flower grade falls to `0.95` (the 5% canonical
  default) rather than a neutral 1.

## What is broken / missing

- The pricing helper does **not** zero a cull grade at a positive quote; the anti-mint
  guarantee lives entirely in `lotConsumptionBlock`.
- That gate checks `lot.grade` only, so a cull snapshot under a sound stamped label
  settles cash on `flower_cull` (F4).
- The `flower_cull` channel, the only cull-specific outlet, is dead for genuine cull
  lots because `cull` is in `UNSOUND_LOT_GRADES` (F1).

## Fix

Make the cull decision one authority: have `settledLotPriceCents` refuse flower `cull`
grades with `payableCents: 0` (or have `lotGradeHoldQuarantineBlock` read
`persistedFlowerSaleGrade`) and remove the contradiction between the `flower_cull`
catalog channel and the unsound-grade set.
