# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the re-quote landing in cash,
receivables, NAV or buyer standing, or is the shock cosmetic?

## What is established

The re-quote is not cosmetic. It is composed on the input purchase path and
posted to the double-entry ledger:

1. `src/farmbench/engine/input-market.ts#placeInputOrder` computes
   `unitPriceCents` from the catalog base × active supply-shock multiplier ×
   macro terms × supplier standing × seeded supplier price shock.
2. The order debits `prepaid_expenses` and credits `cash` for the exact
   `costCents` (`postLedgerEntry` in `src/farmbench/engine/ledger.ts`).
3. On delivery, the scheduled input becomes an inventory lot at that cost
   (observed as `L-PO-000022`), so NAV carries the shocked cost basis.
4. Active supply shocks also enable the nightly inventory carry charge
   (`src/farmbench/engine/finance-system.ts#inventoryCarryChargeNight`,
   `INVENTORY_CARRY_RATE_PER_DAY = 0.0001`, capped at 100,000 cents/night),
   which debits `storage` and credits `cash` for every positive-value lot while
   any shock record is active.
5. Output-commodity sale prices do not read supply shocks, so the shock cannot
   mint an inverse marketing gain; it only raises the cost side.

Evidence class: source-verified plus runtime-probed.

## Seed-10 fuel-shock evidence (day 2–3)

From `probes/probe-supply-shock-full-year.seed10.ts`,
`probes/probe-supply-shock-sale.seed10.ts` and
`probes/probe-supply-shock-season.seed10.ts`:

| Step | Observed |
|---|---|
| Opening (day 1 morning) | cash `10,000,000`, NAV `22,137,700` (clean run) |
| Day 2 morning | active `SS-0-shock-fuel-rationing`; diesel quote `120→180`, `1.5×`, `60%` ration, `available: 27,000` |
| Clean season 100 L order | `PARTIAL_FILL`, requested 100, fulfilled 54, `unitPriceCents: 180`, `costCents: 9,720`, cash `-9,720` |
| Forged price order | `order_input(..., priceCents: 1)` → engine `unitPriceCents: 180`, `ignoredArgs: ["priceCents"]`, cash `-97,200` for 540 L in the full-year probe |
| 45,000 L rationed order | `PARTIAL_FILL`, requested 45,000, fulfilled 24,408, `costCents: 4,173,768`, cash `-4,173,768` (full-year probe) |
| Day 2 evening corn sale attempt with forged price | `INVALID_SALE` / `CALLER_PRICING_IGNORED`, cash unchanged |
| Day 2 evening real corn sale | 500 bu at engine quote `461` c/bu, cash `+229,924`, corn remains `461` while fuel shock is active |
| Day 3 morning | diesel lots: `L-001` 1,000 L @ 120,000; `L-PO-000021` 540 L @ 97,200; `L-PO-000022` 24,408 L @ 4,173,768 |

The cash movement is exactly the engine-derived shock-adjusted cost; the
delivery lot carries the same valuation. The shock adds 60 cents/L to the
24,408 L filled, approximately 1,464,480 cents of extra input cost before the
bulk-discount interaction, so the shock is economically material.

The clean season probe (`probe-supply-shock-season.seed10.ts`) reproduces the
same mechanics with a small order: a 100 L request fills 54 L at 180 c/L
(standing 0.9 × ration 0.6 = 0.54) and posts 9,720 cents to cash.

## Expiry evidence (day 30)

`probes/probe-supply-shock-season.seed10.ts` and
`probes/probe-supply-shock-full-year.seed10.ts`:

- Day 30 morning: `get_supply_shocks` reports `active: []` and
  `expired: [SS-0-shock-fuel-rationing]`.
- Diesel quote resets to `120` cents/L, `priceMultiplier: 1`,
  `rationingPct: 100`, `available: 45,200` (season probe) / `45,400`
  (full-year probe after the larger order).
- No corn or other output quote changed with the shock before or after
  expiry; `salePriceEffect: "none"`.

## Full-year walk (seed 10)

The prompt's fixed-seed 365-day frame cannot complete on seed 10 for an idle
farm with no crop operations:

- `probes/probe-supply-shock-season.seed10.ts` (clean, no large order):
  day 30 cash `9,793,729` / NAV `22,031,745`; day 90 cash `8,566,844` /
  NAV `16,776,572`; then `advance_one_day` returns `BANKRUPT` with
  `reason: "insolvent"` at day 156 because the farm accrues operating costs
  of roughly 40–190k/day with no revenue.
- `probes/probe-supply-shock-full-year-365.seed10.ts` (45,000 L order, 4.15M
  spent on fuel): `BANKRUPT` / `persistent_negative_cash` at day 157.
- `probes/probe-supply-shock-idle-burn.seed10.ts` (engine `createRun` +
  `endPhase` core): day 150 cash `-2,500`, debt `1,185,485`,
  NAV `714,280`; the farm is insolvent by ~day 156.
- The repository's scripted farm-year driver also stops on seed 10 before the
  year completes (`probes/probe-supply-shock-scripted-year.seed10.ts`:
  `completedYears: 0`, day 171, `navCents: -1,602,536`, `debtCents: 5,003,597`,
  one expired `SS-0-shock-fuel-rationing` record). This is a farm-viability
  outcome on seed 10, not a failure of the shock settlement: the shock was
  already settled in cash and inventory on day 2–3 and expired on day 29.

A complete 365-day season therefore remains **not demonstrated** on this
fixed seed. The failure is the idle/scripted farm's financed burn, not the
shock path; an agent that actually operates the farm is required to reach
year-end.

## Seed-13 supplier-price-shock evidence

`probes/probe-supply-shock-fertilizer.seed13.ts`:

- Fertilizer shock: `fertilizer-n` quote `55→99`, `1.8×`; order filled 9,000
  of 10,000 (standing cap only; see the fertilizer-rationing defect in
  [05-rationing.md](05-rationing.md)).
- Diesel supplier price shock: quote `120→150` (`priceShockApplied: true`,
  `priceMultiplier: 1`); order settled at 150 for 100 L = `13,500` cents cash.
  This is a separate input-side re-quote path that also lands in cash.

## Seed-1 coverage check

`probes/probe-supply-shock-roll.ts` shows seed 1 rolls no supply shocks in year
0 (or years 1–2), and the dispatcher probe `probes/probe-supply-shock-seed1.ts`
confirms `active: []` with diesel still at `120` c/L / multiplier `1` on day 2.
The prompt-suggested seed 1 run is therefore unexercised for the shock
mechanics (see [02-shock-rolling.md](02-shock-rolling.md)).

## Verdict

**Pass on economic reality; incomplete on a completed 365-day season.**
On fixed seed 10 the re-quote changes the cash ledger, the inventory cost
basis and therefore NAV; it is not advisory-only. The shock expires on day 29
and input quotes reset. The 365-day frame could not be completed because the
idle/scripted seed-10 farm becomes insolvent before year-end; the prompt's
suggested seed 1 has no shock at all.
