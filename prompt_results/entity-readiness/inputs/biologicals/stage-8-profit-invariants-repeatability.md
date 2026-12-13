# Stage 8: Profit, invariants and repeatability

Entities `mycorrhizal_inoculant` / `seed_treatment`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | One balanced posting per paid application (`src/farmbench/engine/soil-amendments.ts:318-353`); the planting path records without posting (`:439-475`). | source-verified |
| No double count | Inventory credit replaces the cash charge when a full-field lot is consumed (`:293-297, 328-351`). | source-verified |
| Invariants | `assertStateInvariants` each tick; cap and `untilDay` bounds (`src/farmbench/engine/state/invariants-extra.ts:497-511`); the prepaid path can violate the cap (BIO-2). | source-verified |
| NAV | `NavBreakdown` carries `inventory`, `prepaidExpenses`, `obligations`, `debt`, `total` (`src/farmbench/engine/scoring.ts:69-116`). | source-verified |
| Survives tick | `field.amendments` is persistent field state re-read each tick (`src/farmbench/engine/agronomy.ts:1795`). | source-verified |
| Second season | Ordinal-based activity carries a late-year 120-day record into the next year (`src/farmbench/engine/soil-amendments.ts:179-209`). | source-verified |
| Economics | Efficacy bands are provisional engine constants; no committed fixed-seed biological-response benchmark exists. | source-verified (absence) |

## Source-derived arithmetic

- Mycorrhiza: 2,600 ¢/acre for 120 days of ×1.12 uptake; seed treatment: 1,500 ¢/acre for 60 days of ×1.05, capped at ×1.2 combined (`src/farmbench/engine/soil-amendments.ts:47-64, 73-74`).
- A 40-acre mycorrhiza pass costs 104,000 ¢.
- This bounds magnitudes; it does **not** prove a positive return.

## Trace

- Public tools: `order_input`, `apply_soil_amendment`, planting tools, `get_nav_breakdown`.
- Settlement: `placeInputOrder`, `deliverDueInputOrders`, `applySoilAmendment`, `recordPrepaidAmendment`.
- Scheduler/Night: agronomy per-tick pass; finance Night composer (`src/farmbench/engine/finance-system.ts#createFinanceSystem`).
- Persisted state/invariants: ledger, inventory, `field.amendments`.
- Observation/NAV: `computeNav` / `scoreFarmRun` (`src/farmbench/engine/scoring.ts`).

## Findings

- **BIO-4 (Medium):** economics not evidenced (provisional efficacy, no committed fixed-seed benchmark).

## Stage verdict

**Partial.** Technical durability is supported except for the prepaid cap bypass; **economic viability is not evidenced**. No fixed-seed 365-day run was executed, so terminal-state reachability is reasoned from source, not probed.
