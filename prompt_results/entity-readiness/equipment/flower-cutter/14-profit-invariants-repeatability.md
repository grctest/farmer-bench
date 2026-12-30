# 14 — Profit, invariants and repeatability

## Verdict for this stage

**Not established.** Source prices, costs and invariants exist, but no fixed-seed
365-day dispatcher run was executed and the crew-wage gap (FC-F1) prevents a
source-only claim that the per-cut labour loop is economically closed.

## Source-derived cost stack (per 1 acre, `cut_flowers`)

| Line | Authority | Value | Evidence |
|---|---|---|---|
| Cutter purchase | `equipment.json` | 850,000c (5,000c/month equivalent over 170 mo) | source-verified |
| Cutter lease | `equipment.json` | 19,000c/month | source-verified |
| Used purchase | `equipment.json` | 450,000c, condition 58, 2000 h | source-verified |
| Diesel | `dieselQuoteCentsPerL` (fallback 120c) × burn | burn = f(machine, hours, terrain) | source-verified |
| Hand-harvest crew | `HAND_HARVEST_LABOUR.cut_flowers` | 48,000c/acre (custom crew debit) | source-verified |
| Cut-hour factor | `flowerCutHoursValueFactor(12)` | 24/(24+12) = 0.667, applied to price | source-verified |
| Completion fallback cut labour | `crop-completion.ts` | `48000 / 0.667` ≈ 71,964c/acre | source-verified |
| Cooler capital | `FLOWER_COOLER_CAPITAL_CENTS` | 400,000c | source-verified |
| Lay-up | `MACHINE_LAY_UP_COST_CENTS` | 8,500c | source-verified |
| Service | `machineMaintenanceCostCents` | condition-gain quote, floored at NAV gain | source-verified |
| Cut revenue | `cut_flowers` base 650c/bunch; up to 12,000 bunch/ac ceiling across 4 cuts | value = 650 × grade × 0.667 per bunch at 12 h/ac | source-verified |
| Florist channel | `florist_direct` 18 % premium, 2,400 bunches/day, 2 min/bunch | cap/fees published | source-verified |

**Implication:** the economic line is tight and depends directly on which labour
path fires. At 12 h/ac the value factor (0.667) cuts per-bunch revenue by a third,
while `cutLabourCents` more than doubles the published 48,000c/acre crew rate (FC-F3,
FC-F5). Without a fixed-seed run these magnitudes cannot be called profitable or
unprofitable; they are only a source-derived description.

## Invariants and durability

- `postLedgerEntry` (`ledger.ts:150`) posts balanced double entries; `applyEffects`
  recomputes `finance.cashCents` from the ledger.
- `assertStateInvariants` (`state/invariants.ts:256`) runs post-invoke in
  `runner/dispatcher.ts:1660` and `runTick` runs summary invariants each phase.
- `flowerCutLabour` seam is validated in `state/invariants-extra.ts` (unique
  posting keys, non-negative hours/pay).
- `computeNav` (`scoring.ts:1141`) marks the machine once; post-sale proceeds are
  cash, not a duplicate machine value.

## Repeatability gaps

1. `flowerCutLabour` keys are `crop:year:cut:field`; a second season (yearIndex + 1)
   and second field produce new keys, so they are additive. Good.
2. A second cut on the same field in the same year reuses the same stand and a new
   `cutsThisYear`, so it is distinct. Good.
3. The per-cut worker posting is unreachable from the scheduler (FC-F1), which means
   a repeated year cannot be shown to accrue worker wage truth from real execution.
4. There is no cut-height memory or calibration carry-over on the cutter (stage 06).

## What would settle this stage

An explicitly authorised, fixed-seed 365-day public-dispatcher run: buy/lease the
cutter, build the cooler, book the crew, book/activate the harvest order, hold in
the cooler, sell to `florist_direct`, run the Night ticks, and reconcile the
resulting ledger against the cut lots. This was **not** run in this audit.

## Proposed regression scenarios

- **Positive:** two consecutive seasons; cutter retains condition/hours/service
  counters and a second year's cuts book new postings.
- **Negative:** replay the same cut from the same input state; grading and
  postings dedupe rather than double.
