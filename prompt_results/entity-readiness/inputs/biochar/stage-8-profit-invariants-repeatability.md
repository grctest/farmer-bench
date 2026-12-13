# Stage 8: Profit, invariants and repeatability

Entity `biochar`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | One balanced posting per application (`src/farmbench/engine/soil-amendments.ts:318-353`); purchase/delivery as stage 2. | source-verified |
| No double count | Inventory credit replaces the cash charge when a full-field lot is consumed (`:293-297, 328-351`). | source-verified |
| Invariants | `assertStateInvariants` each tick; amendment cap and `untilDay` bounds (`src/farmbench/engine/state/invariants-extra.ts:497-511`). | source-verified |
| NAV | `NavBreakdown` carries `inventory`, `prepaidExpenses`, `obligations`, `debt`, `total` (`src/farmbench/engine/scoring.ts:69-116`). | source-verified |
| Survives year boundary | `durationDays` 730 and ordinal-based activity keep a late-year application live into year 2 (`src/farmbench/engine/soil-amendments.ts:179-209`). | source-verified |
| Second season | The same record still contributes in the next crop year (`:199-209`). | source-verified |
| Economics | Efficacy bands are provisional engine constants; no committed fixed-seed biochar-response benchmark exists. | source-verified (absence) |

## Source-derived arithmetic

- Cost: 9,800 ¢/acre (`soil_amendment.json:36`), so 40 acres costs 392,000 ¢.
- Uptake: +7 % quality while active, capped at +20 % combined (`src/farmbench/engine/soil-amendments.ts:73-74`).
- Water: +12 % water-holding, capped at +30 % combined (`:494-504`).
- Duration: 730 days ≈ two crop years, so the per-year cost is roughly half the sticker.
- This bounds magnitudes; it does **not** prove a positive return.

## Trace

- Public tools: `order_input`, `apply_soil_amendment`, `get_nav_breakdown`.
- Settlement: `placeInputOrder`, `deliverDueInputOrders`, `applySoilAmendment`.
- Scheduler/Night: agronomy per-tick pass; finance Night composer (`src/farmbench/engine/finance-system.ts#createFinanceSystem`).
- Persisted state/invariants: ledger, inventory, `field.amendments`.
- Observation/NAV: `computeNav` / `scoreFarmRun` (`src/farmbench/engine/scoring.ts`).

## Findings

- **B-3 (Medium):** economics not evidenced (provisional efficacy, no committed fixed-seed benchmark).

## Stage verdict

**Partial.** Technical durability is supported (the 730-day record survives the year boundary); **economic viability is not evidenced**. No fixed-seed 365-day run was executed, so terminal-state reachability is reasoned from source, not probed.
