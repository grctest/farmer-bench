# Stage 8: Profit, invariants and repeatability

Entity `compost`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | One balanced posting per application (`src/farmbench/engine/soil-amendments.ts:318-353`); purchase/delivery as stage 2. | source-verified |
| No double count | Inventory credit replaces the cash charge when a full-field lot is consumed (`:293-297, 328-351`). | source-verified |
| Invariants | `assertStateInvariants` each tick; `untilDay` bounded at 730 and record fields validated (`:301-317`). | source-verified |
| NAV | `NavBreakdown` carries `inventory`, `prepaidExpenses`, `obligations`, `debt`, `total` (`src/farmbench/engine/scoring.ts:69-116`). | source-verified |
| Survives tick | `field.amendments` is persistent field state re-read each tick (`src/farmbench/engine/agronomy.ts:1391, 1795, 1969`). | source-verified |
| Second season | Authored duration plus `untilYearIndex` carry a late-year application across the boundary (`src/farmbench/engine/soil-amendments.ts:179-209`). | source-verified |
| Economics | Efficacy bands are provisional engine constants; no committed fixed-seed compost-response benchmark exists. | source-verified (absence) |

## Source-derived arithmetic

- Cost: 4,200 ¢/acre (`soil_amendment.json:24`), so 40 acres costs 168,000 ¢.
- N credit: 18 kg N/ha over 365 days = 18/(365×4) ≈ 0.0123 kg/ha per tick (`src/farmbench/engine/crop-nutrients.ts:42-59`).
- Uptake: +4 % quality while active, capped at +20 % combined with other amendments (`src/farmbench/engine/soil-amendments.ts:73-74`).
- This bounds magnitudes; it does **not** prove a positive return.

## Trace

- Public tools: `order_input`, `apply_soil_amendment`, `get_nav_breakdown`.
- Settlement: `placeInputOrder`, `deliverDueInputOrders`, `applySoilAmendment`.
- Scheduler/Night: agronomy per-tick pass; finance Night composer (`src/farmbench/engine/finance-system.ts#createFinanceSystem`).
- Persisted state/invariants: ledger, inventory, `field.amendments`.
- Observation/NAV: `computeNav` / `scoreFarmRun` (`src/farmbench/engine/scoring.ts`).

## Findings

- **C-7 (Medium):** economics not evidenced (provisional efficacy, no committed fixed-seed benchmark).

## Stage verdict

**Partial.** Technical durability and accounting are supported; **economic viability is not evidenced**. No fixed-seed 365-day run was executed, so terminal-state reachability is reasoned from source, not probed.
