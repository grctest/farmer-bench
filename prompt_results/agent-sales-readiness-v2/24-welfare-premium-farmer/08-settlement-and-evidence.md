# 08 — Settlement and evidence: does welfare value land in cash, receivables, NAV or standing?

Stage question: over a fixed-seed 365-day year, does welfare value actually land
in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Where each welfare-priced leg settles

| outlet | tool | what moves | probe |
|---|---|---|---|
| livestock product | `sell_product` / `sell_direct` → `sellLivestockProduct` | cash same tick (`netRevenueCents`), inventory decrement, lot slot | `SELL_HIGH` cash +335, `SELL_LOW` cash +315 |
| live-head sale | `manage_livestock action=sell` → `sellLivestock` | cash same tick (`netRevenueCents`), head and book value removed | `CALLER_PRICE` liveSale: 1 head, net 121c, `welfareMultiplier 1.023` |
| live auction | `manage_livestock action=auction` | `welfareAdjustedAuctionBaseCentsPerHead` in the bid | `source-verified` (`registry-livestock-depth.ts:412-418`) |
| processor delivery | `send_to_processing` | scheduled receivable (`scheduledId`, `pickupDay`, `payoutCents`), head removed, processor standing moved | `PROCESSOR_HIGH`: payout 1528 vs 1500 base, standing 50 → 52, head 60 → 50 |
| processor pickup miss | Night settlement of scheduled pickups → `processorPickupOutcome` | missed pickup + 15% payment cut when welfare < 50 (`WELFARE_REFUSAL`) | `source-verified` (`livestock.ts:714`, `livestock-health.ts:476`) |

Every leg is cash or receivable, not a notice. The product and live-head legs
post cash in the same call (probe cash deltas); the processor leg books a
receivable collected on `pickupDay`.

## 365-day season (`--seed 1`, arm `SEASON`)

Loop: one 60-head layer flock (seed-1 opening herd, `H-001`) with a seeded
`layer-ration` inventory; each day real `manage_livestock` feed, `husbandry_task`
water, bedding every 5 days; collect eggs and sell them through `sell_product`
every day; days 200–205 skip care to exercise the decline; days 206–365 resume
care. The loop is 1,460 real `end_phase` ticks through the public tool surface.
The probe also detours contaminated egg lots through `dispose_contaminated_eggs`
(0 were produced in this clean run).

| metric | value |
|---|---|
| days simulated | 365 |
| egg sales settled | **136** |
| egg revenue (gross) | **121,766c** |
| welfare premium realised (Σ revenue − revenue/multiplier) | **4,980c** (4.1% of egg revenue) |
| welfare penalty realised | 0c |
| welfare score on sale days | 76–87 |
| welfare multiplier on sale days | 1.025–1.05 |
| care actions that returned OK | 789 |
| contaminated egg lots disposed | 0 |
| water thaw / repair calls | 0 / 0 |
| phase-advance failures | 0 |
| final cash (day 365) | 1,921,590c |
| final NAV (day 365) | 9,924,794c |
| flock head | 60 → 0 (no layer herd by ~day 270) |

Welfare trajectory (every 30 days plus the deliberate neglect window):

| day | welfare score | multiplier | head | cash (c) |
|---|---|---|---|---|
| 1 | 83 | 1.041 | 60 | 10,000,000 |
| 30 | 87 | 1.05 | 43 | 9,843,497 |
| 60 | 84 | 1.043 | 39 | 9,489,669 |
| 90 | 83 | 1.041 | 35 | 9,359,551 |
| 120 | 80 | 1.034 | 30 | 9,253,895 |
| 150 | 67 | 1.005 | 19 | 9,153,429 |
| 180 | 67 | 1.005 | 8 | 9,045,459 |
| 200 | 67 | 1.005 | 4 | 8,970,641 |
| 203 (neglect) | 50 | 1.0 | 4 | 8,961,556 |
| 205 (neglect) | 50 | 1.0 | 3 | 8,958,531 |
| 210 (care resumes) | 67 | 1.005 | 3 | 8,930,439 |
| 270 | 67 | 1.005 | 0 | 6,879,224 |
| 360 | 67 | 1.005 | 0 | 2,252,894 |

Sample sale rows (first sales; `cashDeltaCents` includes the 1–4c friction):

```
day 2  qty 45  revenue 1249  cashDelta 1246  welfareScore 83  mult 1.041
day 3  qty 48  revenue 1332  cashDelta 1328  welfareScore 83  mult 1.041
day 4  qty 50  revenue 1388  cashDelta 1384  welfareScore 83  mult 1.041
day 5  qty 45  revenue 1260  cashDelta 1256  welfareScore 87  mult 1.05
```

## What the season proves

- **The premium lands in cash.** 136 settled egg sales through `sell_product`
  earned **4,980c of welfare premium** on 121,766c gross; every sampled cash
  delta equals `revenueCents − frictionCents` (e.g. 1,249 − 3 = 1,246).
- **The score stayed above the 65 floor through the productive window.** The
  flock sold at score 76–87 (multiplier 1.025–1.05) from day 2 through the last
  sale (~day 140).
- **Removing care does move the score.** Days 200–205 without care took the
  score 67 → 50 and the multiplier 1.005 → 1.0 (premium erased). No sale landed
  in that window because the flock was down to 3–4 head and had stopped laying —
  so the **sub-50 penalty is proven separately** by the `SELL_LOW` arm (score 43
  → multiplier 0.986 → 316c vs 320c base).
- **The premium is a small edge, not a profit engine.** 4.1% of egg revenue over
  the producing years; the flock's natural decline from 60 to 0 head means the
  welfare premium stream ends around day 140 and the farm then burns cash
  (10.0M → 1.92M). Restocking/replacement is outside this lens, but an agent
  that only holds the opening flock cannot run a full-year welfare premium to
  day 365.
- **The layer flock declined to zero head.** Head 60 → 43 by day 30 → 19 by day
  150 → 0 by day 270. This is the seed-1 flock lifecycle/attrition, not a
  welfare-sale defect, but it caps the reachable premium.

## Gaps / fixes

- **No bug in settlement.** The premium and penalty multipliers are applied
  before the ledger post and the response returns the exact `welfareScore` and
  `welfareMultiplier` used, so the cash delta is auditable.
- **The season cannot reach below 50 through care neglect** for this flock
  (see finding M-3); the below-50 leg needs the overstocked/low-health state
  patch used by `SELL_LOW`/`PROCESSOR_LOW`.
- **Finding H-1 (high): the below-50 penalty is nearly flat** — see
  [04-penalty-band.md](04-penalty-band.md).
- **Processor payment timing** (`pickupDay`) is not in the tool description;
  the agent sees no cash change on the `send_to_processing` tick and must look
  for the scheduled receivable (`get_finance` / `get_observation`).
- **Finding H-2 (high): a contaminated egg lot blocks sales with a
  `HARNESS_ERROR`** (unregistered `LOT_QUARANTINED`). This clean season produced
  no contaminated lots (0 disposals), but the first-pass loop hit one on day 12
  when care gaps increased floor-egg contamination — see
  [findings-and-fixes.md](findings-and-fixes.md) H-2.
