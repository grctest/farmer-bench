# 65 Stage 7 — Profit (bulk vs JIT vs shocked vs overbought)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `refuel`, `order_input`, `apply_*`/work-order consumption downstream | `machinery-logistics.ts:755`; `inputs.ts:158` |
| Registration | Machinery + inputs groups | registry (01) |
| Handler | Consumption: scheduler/machinery burn fuel by operation; input lots consumed by application/planting handlers (downstream scope) | `engine/machinery.ts#machineFuelBurnL:1458`; `engine/scheduler/index.ts#runScheduler:678` |
| Mutation | Burn debits fuel expense/postings in machinery Night; delivered input lots carry prepaid amount as value until consumed | `machinery-system.ts` burn pass; `input-market.ts:1057-1093` |
| Night caller | Machinery system (burn, fuel delivery), market system (input delivery), finance (interest, carry) | `systems.ts#createStandardSystems` |
| State | Yard/machine tanks, inventory lots, prepaid, cash, debt | as above |
| Observation | Refuel economics in results (`effectiveCentsPerL, discountCents`); order economics in results; NAV via scoring | `machinery-logistics.ts:925-926`; `input-market.ts:980-999` |
| Ledger/NAV | All purchases post balanced prepaid/expense legs; `computeDetailedNav` reads ledger + lots (`prepaid_expenses` asset at `scoring.ts:611`) | `engine/scoring.ts#computeDetailedNav:1652` |
| Evidence class | source-verified paths; committed-artifact reference (README seeds 1–3 unprofitable) | — |
| Gate verdict | **Technical path functional; economics not established** | below |

## Strategy comparison (source-derived)

- **Bulk fuel:** 500 L saves 2%, 1,000 L saves 5% of (floored-base+fee);
  delivery fee 15c/L on every yard litre makes small frequent buys costly —
  bulk edge is real in-model. Cap 2,000 L cumulative prevents hoarding past one tank.
- **Bulk fertilizer/feed/seed (coop):** tiers 4%/7%/10% at 10/25/50 units —
  but exact-threshold orders lose the tier (04, 90% fill), so realised edge
  needs ~11% over-order; chemicals-default and diesel-input have **no** edge.
- **JIT:** next-morning delivery for most suppliers removes stockout risk at
  no premium except possible seeded price shock (+25% draw) — JIT is cheap
  insurance in-model; bulk timer's edge is therefore mainly the tier discount
  minus carry/interest, which is thin at 2–5% (fuel) and fragile (inputs).
- **Shocked:** pre-bought delivered stock is immune to rationing; pending
  orders are cut/refunded (05). Carry charge during shocks (06) taxes the
  bridge stock at 0.01%/day — small vs 25% shock repricing.
- **Overbought:** fuel capped cumulatively; inputs uncapped cumulatively
  (64-05) so overbuy risk is cash/prepaid lockup + shock-carry, not engine refusal.

## Gates

- **Exposed→Settled: Pass** for the purchase→hold→consume→NAV chain
  (with 02/04/06 partials inherited).
- **Repeatable/economical: Not verifiable.** No 365-day bulk-buyer run was
  probed (seed 1 would be the probe seed; not executed). Tier arithmetic
  proves a *possible* small edge on fuel/coop inputs and *no* edge on
  chemical-default/diesel-input; whether it survives shocks, carry,
  interest and consumption losses over a full season is a runtime question.
  **Economic viability: not established.** Generic reference unprofitability
  (committed-artifact) does not prove this persona loses either.

Findings → inherits 65-M1..M5; no additional profit-path defect found.
