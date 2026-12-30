# Stage 2 — Accepted grades

**Status: works — off-grade bunches are refused, but the refusal disposes the lot and
moves cash (finding F6).**

## What must happen

A bunch lot carries a persisted grade the channel accepts; an off-grade (cull) bunch
is blocked at the dispatcher rather than priced as a top-grade bunch; grade is read
from state, never a caller label.

## Inspected source

- `src/farmbench/engine/direct-channels.ts#channelAcceptsGrade`, `#isCullChannel`,
  `#CULL_GRADE`.
- `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade`.
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
  (`sell_direct`: `directSaleEffectiveGrade`, `gradeAccepted`, `eligibleLots`).
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (grade haircut).
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`
  (`florist_a` 0%, `florist_b` 8%, `florist_c` 22%, `cull` 65%).

## Fixed-seed probe (`--seed 1`)

```
honest sale: 100 florist_a bunches  -> ok, priceCentsPerUnit 709, grade florist_a
grade haircut: 50 florist_b bunches -> ok, priceCentsPerUnit 653, grade florist_b
off-grade sale: cull -> florist_direct -> ok:false, code:UNACCEPTED_GRADE,
   cashDelta: -625
```

(seed 2 produces the same codes and price direction.)

## Assessment

- The persisted grade is authoritative: `persistedFlowerSaleGrade` takes the worst of
  the lot label and the `flowerQuality` snapshot, flooring unknown labels to `cull`;
  a caller `grade` argument is echoed in `ignoredArgs`.
- `florist_a` settles at 709 c; a `florist_b` lot settles at 653 c (the 8% haircut
  reaches the settled price via `settledLotPriceCents`), so the grade ladder is live.
- A `cull` lot to `florist_direct` is refused with `UNACCEPTED_GRADE` — it is not
  priced as a premium bunch.
- **Finding F6:** the refusal is not side-effect free. `disposeRefusedLotForForcedSale`
  → `disposeFlowerLot` removes 25 bunches and posts a 25 c/bunch loss, so cash moves
  −625 c on a rejected attempt, and the response does not name `flower_cull` as the
  valid outlet (`enablingTool` absent). This violates the "rejections leave balances
  unchanged" standard for the rejection itself, even though disposal is a documented
  paid exit.
