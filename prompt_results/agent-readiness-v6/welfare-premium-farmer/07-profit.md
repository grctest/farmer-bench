# Stage 7 — Profit

Goal: reconcile care/housing/training/transport/disposal/treatment costs
against premium cash, blocked sales, mortality and terminal NAV, repeat a
cycle and cross a year boundary, and separate technical support from economic
viability.

Seed / ruleset / opening / horizon as in the README (seed 1 intended,
`realism_v1`, opening layer herd `H-001` 60 head, 365 days / 1,460 ticks). **No
runtime 365-day probe was run**, so this stage reports source-verified cost and
premium structure and source-derived arithmetic only. It does not claim seed-1
profitability.

## Evidence matrix

| # | Claim | Evidence | Class |
|---|---|---|---|
| 7.1 | Welfare premium on price: `max(0, (s−65)/35)·0.08`; ≤50 → `0.9 + s/50·0.1`; max reachable score 98 → ceiling ×1.075 | `livestock-welfare.ts:74-90`, weights `:107-220` | source-verified |
| 7.2 | Procedure multiplier 0.97..1.03, applied only at `manage_livestock sell` / cull quote | `livestock-welfare.ts:231-238`; `registry-livestock.ts:2847` | source-verified |
| 7.3 | Care costs: vaccinate 5,000c, vet 15,000c, foot_trim 3,000c, shear 2,000c, dispose 2,500c + renderer 5,000c / compost 1,500c | `care.ts:54-160`; `animal-care.ts:700-760` | source-verified |
| 7.4 | Routine procedures charge `costCents × head` and a 50% complication fee; `pen_cleaning` 1,200c/head | `routine-husbandry.ts:270-310`, `:48-105` | source-verified |
| 7.5 | Housing cost is per head-day (confinement 2c, freestall 3c, brooder 1c, pen 1c; freerange/pasture 0) | `HOUSING_GUIDE_MATRIX`, `housing.ts:188-286` | source-verified |
| 7.6 | Feed is inventory-backed (`creditCareReserves` debits `feed`, credits `inventory`); no unpriced feed credit | `care.ts:615-700` | source-verified |
| 7.7 | Transport costs: shrink % folded into `payoutMultiplier`; mortality head removed with its book value | `livestock-welfare.ts:328-374`; `registry-livestock.ts:2970-2995` | source-verified |
| 7.8 | Blocked sales: processor floor `DELIVERY_REJECTED` (no head/cash move); sale gate rejections before cash | `livestock-processing.ts:1006-1070`; `livestock-sale-gate.ts:494-700` | source-verified |
| 7.9 | Terminal NAV includes livestock value and receivables; `computeNav` uses `livestockNavValueCents` and ledger balances | `scoring.ts:1141`, `:857-900` | source-verified |
| 7.10 | Night `settleDueProcessing` collects receivables and writes off missed pickups once | `market-system.ts:1146-1230` | source-verified |
| 7.11 | Year boundary: herd care timestamps are (yearIndex, day), paddock rest clock, vaccines and procedure records are all year-aware | `care.ts`, `workforce.ts`, `grazing.ts`, `routine-husbandry.ts` | source-verified |
| 7.12 | Day-365 coop/tax ordering is handled by the finance composer (no special welfare path) | `lat.md/finance.md`; `finance-system.ts` | source-verified |

## Source-derived welfare economics

- **Maximum premium ceiling** — at the highest reachable score (98) the
  price multiplier is ×1.075; at the `good` floor (65) it is ×1.000; below 50
  it degrades to ×0.90..1.00. On top of that, a clean procedure history adds at
  most ×1.03, and that term is only applied on `manage_livestock sell` (WP-15).
  So the top-band premium persona can command at most ≈ ×1.107 on live-head
  sales, and ≈ ×1.075 on product lots.
- **Cost structure** — welfare maintenance is paid in care costs
  (vaccinate/vet/foot-trim/shear/dispose), routine-procedure costs (× head),
  and housing per-head-day cost. For the opening 60-layer flock in a
  confinement house, housing alone is 60 × 2c/day = 120c/day ≈ 43,800c/year;
  moving to free-range/pasture drops housing cost to 0 but raises feed ×1.08
  and exposes fox raids (3% take/night on raid events). A `good` band
  (65+, premium start) at 0.0% premium means the band is not yet paid for
  until the score clears 65.
- **Break-even shape** — because the premium is a share of gross, the welfare
  spend must stay below ≈7.5% of baseline gross (or ≈10.7% with procedure) for
  the edge to be positive. That is a structural, seed-independent bound; the
  actual seed-1 outcome was not probed.

## End-to-end trace

1. **Exposed** — the sale and housing tools above; `get_welfare_report`,
   `husbandry_task`, `manage_workforce`, `manage_livestock`, `sell_product`,
   `send_to_processing`, `cull_livestock`, `process_livestock`.
2. **Reachable** — all phase- and domain-gated; the opening flock can reach
   `good` band with care + housing + procedure history without hidden state.
3. **Executed** — every cost posts `postLedgerEntry`; the premium applies in
   the sale settlement functions; the processor floor refuses before cash/head.
4. **Effective** — cash, inventory, head, receivables all derived from
   persisted truth; no caller label sets revenue.
5. **Observable** — `get_welfare_report`, observation `welfare` block, alerts,
   `namedDeadlines`.
6. **Settled/durable** — `assertStateInvariants` + `assertSummaryInvariants`
   reconcile cash; NAV via `computeNav`; receivables settle at Night.
7. **Repeatable** — annual guards on wool, once-keys on payments; a second
   cycle (year 2) re-uses the same seams.

## Notes / defects

- **WP-13 (Medium)** — the premium ceiling is narrow (×1.075) and the band
  starts at 65, so a herd at 65–75 gets ≤2.3%; the persona's economic edge
  depends on keeping cost below ~7.5% of gross — and the only uplift above that
  comes from the procedure multiplier which is not applied at every outlet.
- No seed-1 or reference-year profitability claim is made.
