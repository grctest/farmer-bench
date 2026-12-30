# Stage 6 — Unsold perishability

**Question:** does an unsold flower lot actually spoil or write down after the
holiday, or does `SHELF_LIFE_SPOILAGE_SHARE` / the graded-lot expiry gate never
fire?

**Outcome:** `partial` — vase-life decay and NAV haircut do fire; the lot's book
`valueCents` is never written down, `SHELF_LIFE_SPOILAGE_SHARE` is never used
for bunches, and the `flower_cull` outlet is blocked as `UNSOUND_LOT`.
(`runtime-probed` + `source-verified`.)

## Probe command and seed

```sh
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-audit.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-details.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-readout.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-cull.ts
```

Fixed seed: `1`. Probe blocks: `s6-perishability`, `cooled-vs-uncooled-10n`,
`demand-partial`, `cull-outlets`. Ledger deltas noted below.

## Observed result

30 nights of decay (seed 1), starting from a 300-bunch `florist_a` lot at
650c/bunch (book 195,000c):

| Path | Grade | Qty | `valueCents` | per bunch | NAV delta |
|---|---|---:|---:|---:|---:|
| cooler-held (3.5°C / 92.5% RH) | `cull` | 297 | 193,050 | 650 | |
| no cooler | `cull` | 294 | 191,100 | 650 | |

- `advanceStoredCropQuality` decays grade through vase life
  (`crop-quality.ts:1331-1430`). After 10 nights both paths are already `cull`
  with `remainingVaseLifeDays: 0`; the cooler path only loses ~1% fewer bunches
  (297 vs 294).
- The quantity loss (`targetLoss` 1% per grade step, clamped 0–5%) scales
  `valueCents` by the same `keep` ratio, so `valueCents = 650 × quantity` stays
  at 650/bunch even at `cull`. The grade haircut (0.65) is never reflected in
  the lot's book value.
- NAV does drop: `computeNav` subtracts the full lot value via
  `refusedLotNavHaircutCents` because `UNSOUND_LOT_GRADES` includes `cull`
  (`scoring.ts:797-823`, `food-safety.ts:561-571`). So NAV is written down, but
  the persisted `valueCents` still claims 650/bunch.
- `SHELF_LIFE_SPOILAGE_SHARE` (`value-added-processing.ts:299`) is only read by
  value-added finished-goods paths (`value-added-processing.ts:1335,1366`,
  `postharvest.ts:776,807`, `observe-alerts.ts:2776`). Flower bunches have lot
  ids like `...-cut1` (not graded-lot ids), so `gradedLotSaleGate` returns
  `null` and the shelf-life gate never fires.
- **Cull outlet is dead:** selling a `cull`-grade 100-bunch held lot through
  `sell_direct` channel `flower_cull` returns
  `code: "UNSOUND_LOT", enablingTool: "sample_lot", payableCents: 0,
  disposalCostCents: 2500` (no cash). The `flower_cull` catalogue row exists
  (900/day, -60% premium, accepted grade `cull`), but
  `lotConsumptionBlock` → `lotGradeHoldQuarantineBlock` rejects `cull` before
  the channel is reached. `florist_direct` returns `UNACCEPTED_GRADE` (correct).
- **Partial demand settlement corrupts the leftover lot:** with a 300-bunch
  `florist_a` cooler lot, `settle_florist_demand` for 50 returns
  `code: OK, revenueCents: 32500, culledBunches: 250`, but leaves
  `quantity: 250, grade: "cull", valueCents: 195000` (780/bunch), cash delta
  +32,500 and `navDelta: -162500`. Selling 50 bunches destroyed 195,000 of NAV (cash +32,500
  minus a 195,000 unsound-lot haircut) while the lot's `valueCents` did not
  shrink at all.
- `settle_florist_demand` for the full 300 returned `CAPACITY_EXCEEDED`
  (seed-1 cap 249), so the "full take" path is unreachable for that lot on that
  seed.

## Source symbols inspected

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`
- `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`,
  `persistedFlowerSaleGrade`
- `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (remainder
  block lines ~596-631), `disposeFlowerLot`
- `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE`,
  `gradedLotSaleGate`
- `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES`,
  `lotGradeHoldQuarantineBlock`, `lotConsumptionBlock`
- `src/farmbench/engine/scoring.ts#refusedLotNavHaircutCents`
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` (grade gate and
  `lotConsumptionBlock` lines ~919-955)
- `src/farmbench/catalog/data/markets/markets.json#flower_cull`

## Fixes

1. **Fix the cull outlet.** `sell_direct` calls `lotConsumptionBlock` for every
   non-graded lot, and `cull` is in `UNSOUND_LOT_GRADES`. Either exempt the
   dedicated `flower_cull` channel (accepted grade `cull`) from the unsound
   grade block, or remove `cull` from the soundness set for flower lots while
   keeping the sale gate to the cull channel. Add a test that `flower_cull`
   accepts a `cull` bunch lot.
2. **Scale `valueCents` on partial `settle_florist_demand`.** In the remainder
   block, multiply `valueCents` by `leftover / lot.quantity` and only mark the
   unsold remainder `cull` if that is explicit design; otherwise keep the
   untouched grade.
3. **Write down the book value on grade drop.** In
   `advanceStoredCropQuality`'s flower branch, apply the `GRADE_DISCOUNTS`
   haircut to `valueCents` (or store a realistic market value), so the lot
   cannot sit at 650c/bunch at `cull` and rely on a separate NAV haircut.
4. **Decide the `SHELF_LIFE_SPOILAGE_SHARE` seam.** If flower bunches are meant
   to use it, stamp flower lots as shelf-life lots; otherwise remove the implied
   claim from the flower docs.

## Ranking by defect class

- Advisory-only helper: `SEASONAL` peak / `SHELF_LIFE_SPOILAGE_SHARE` (never
  reaches a bunch sale path).
- Notice-only tool: `advanceFlowerEnterpriseNight` expiry notice — it does not
  dispose or write down; correct as notice, must not be counted as closure.
- Silent default: partial demand settlement stamps `cull` and leaves
  `valueCents`; `lotGradeHoldQuarantineBlock` silently misclassifies the
  dedicated cull grade as unsound.
- Caller-supplied price: correctly rejected (Stage 7).
