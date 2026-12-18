# Stage 7 — Profit (bulk vs just-in-time vs shocked vs overbought strategies through consumption, work, crop-sale gates, cash and NAV)

**Stage verdict: Not verifiable.** No run was executed (no tests, no live model, no fixed-seed dispatcher probe). Source arithmetic can establish where the buy-low edge exists and where it is blocked, but it cannot establish that a seed-1 / standard / 365-day persona run reaches profit.

## Gate assessment

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | Pass — observation, `get_nav_breakdown`, `get_input_market`, finance and scheduler surfaces are published; all sale outlets enforce gates (`lat.md/tool-catalog.md:76-90`). | source-verified |
| Reachable | Pass (structural) for a correct agent; not exercised. | source-verified |
| Executed | Not re-probed; statically wired (stages 1-6). | source-verified / not re-probed |
| Effective | Partial — bulk discounts and shock rationing are engine-authoritative; fuel price-timing is blocked (F-03, F-04) and ordered diesel is stranded (F-01). | source-verified |
| Observable/recoverable | Pass structurally; `get_nav_breakdown`, `get_observation.cashFlow`, notices/deadlines. | source-verified |
| Settled/durable | Pass structurally — inventory/prepaid/cash/NAV post once; invariants run each tick (`tick.ts#runTick:116-118`). | source-verified |
| Repeatable/economical | **Not verifiable** — no 365-day seeded run; no persona profitability claim. | not re-probed |

## Source-derived arithmetic (no runtime)

| Strategy | Source arithmetic | Result |
|---|---|---|
| Bulk fertilizer/chemicals | Supplier tiers 4%/7%/10% at 10/25/50 units on `unitPriceCents * fulfillable` (`manifest.json:61-73,84-97`; `input-market.ts:804-812,259-267`). Supplier standing multiplier and shock/commodity macro apply to the same unit price (`:752-803`). | Discount is realized at purchase; inventory NAV counts `lot.valueCents` (`scoring.ts:771-779`). **Edge exists** for inputs bought in bulk. |
| Just-in-time inputs | Lead time 1 day (`next_morning`, `:655-660`), planted-before-delivery yields `NEEDS_INPUT_DELIVERY` rather than a silent no-op (`lat.md/tool-catalog.md:82`). | Works; no bulk discount at small quantity. |
| Bulk fuel via `refuel` yard restock | 2% at 500 L, 5% at 1,000 L (`fuel-pricing.ts:16-19`); delivered cost `(base+15)*qty - tier` with `base = max(120, quote)` (`:52-54`). | Discount realizes, **but** a macro dip below 120 c/L is discarded by the floor (F-04). Energy beta 0.6 never receives a move (F-03). |
| Bulk diesel via `order_input` | 2%/5% at 500/1,000 units from `fuel_terminal` (`manifest.json:117-126`) — cheaper gross — but lot arrives with no `fuelGrade` (`input-market.ts:907-920,1050-1135`) and `refuel` refuses it (`machinery-logistics.ts:1029-1044`). | **Capital stranded**; the apparent cheap bulk diesel cannot be burned (F-01). Also bypasses 2,000 L yard cap (F-06). |
| Shocked year | Multipliers floor at 1 (raise only), rationing cuts fills, substitutes restore 50% (`supply-shocks.ts:113-124,202-235`); inventory carry debits cash only under active shocks (`finance-system.ts:62-108`). | Holding inventory bridges shocks but incurs a bounded modeled carry cost — a real trade-off, not narrative. |
| Overbought inputs | Cash is spent at order (`prepaid_expenses`); inventory NAV at basis; no general expiry/haircut for fertilizer/chemicals in the cited paths; carry only under active shocks. | Overbuying is expensive in cash/NAV basis but not separately penalized outside shocks. |

## Sale/outlet gate parity (structural, not probed)

Raw lots must use crop-sale channels; `sell_product` gives a unit-aware redirect rather than `NOT_FOUND` (`lat.md/tool-catalog.md:80`; `market-sale-redirect.ts#cropSaleRedirectFor`). Elevator `settle_elevator` ignores caller basis/premium (`tool-catalog.md:82`). `computeDetailedNav` (`scoring.ts:1922`) values inventory at basis and includes prepaid expenses/liabilities. These gates mean a bought input cannot be monetized by a caller-declared grade/price; no runtime verification was performed.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Bulk input discounts are engine-authoritative | `manifest.json:61-73,84-97`; `input-market.ts:804-812` | source-verified |
| Fuel price-timing blocked by floor and inert energy leg | `fuel-pricing.ts:52`; `input-market.ts:80,122` | source-verified (F-03, F-04) |
| Cheap ordered diesel cannot be burned | `input-market.ts:1050-1135`; `machinery-logistics.ts:1029-1044` | source-verified (F-01) |
| Shock inventory bridging has a modeled bounded carry cost | `supply-shocks.ts:113-124,202-235`; `finance-system.ts:59-60,62-108` | source-verified |
| Sale gates and NAV trust persisted truth | `lat.md/tool-catalog.md:80-82`; `scoring.ts:765-814,1922` | source-verified |
| Persona can reach terminal state / profit on seed 1 | No run executed; operator prohibits tests and live probe | not re-probed |

## Verdicts to report separately

- **Technical support (stage 7): Partially functional** — all structural gates are wired, but two open defects (F-01, F-04) prevent the fuel-timing edge and the schema/observation drift adds friction.
- **Economic result: Not verifiable** — no fixed-seed 365-day run; neither generic reference profitability nor any single seed is claimed to prove this persona. Source arithmetic supports an input-quantity discount edge and rejects a fuel price-timing edge.
