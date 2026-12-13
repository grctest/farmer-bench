# Stage 8: Profit, invariants and repeatability

Entities `seed-*` / variety ids. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | Seed purchase posts prepaid/cash once (`src/farmbench/engine/input-market.ts:920-932`); planting posts seed/inventory for the consumed lots once the order binds (`src/farmbench/tools/registry-work-order-planting.ts:1599-1620, 530-549`). | source-verified |
| No double count | `seedCostCents` is the consumed lot value when inventory is used, so the inventory credit equals the removed book value (`:1079-1083, 530-549`). | source-verified |
| Invariants | `assertCropStands` validates population, GDD, quality and seed-quality fields on every sweep (`src/farmbench/engine/state/invariants.ts`). | source-verified |
| NAV | Seed inventory is in the `inventory` NAV bucket (`src/farmbench/engine/scoring.ts:69-116`). | source-verified |
| Second season | Stands carry `plantingYear`; field history records the crop; seed lots persist across the boundary. | source-verified |
| Economics | No committed fixed-seed seed/variety-response reconciliation; population bands and seed counts are provisional (`src/farmbench/catalog/seed-populations.ts:35-39, 100-105`). | source-verified (absence) |

## Source-derived arithmetic

- Corn seed at 1 ¢/seed (`seed.json`) with a 32,000 seeds/ac target is ≈ 32,000 ¢/ac before variety premium; a 96 %-yield early variety trades 4 % yield for a −4 % seed premium (`varieties.json` corn_early_95rm).
- Population loss is linear in `yieldPotential`, so seeding 80 % of target costs 20 % of the population factor.
- This bounds magnitudes; it does **not** prove a positive return.

## Trace

- Public tools: `order_input`, `plant_field`, `get_nav_breakdown`.
- Settlement: `placeInputOrder`, `deliverDueInputOrders`, `createPlantingWorkOrder`, `applyPlantCompletion`.
- Scheduler/Night: scheduler completion; agronomy growth pass.
- Persisted state/invariants: ledger, inventory, `CropStand`.
- Observation/NAV: `computeNav` / `scoreFarmRun` (`src/farmbench/engine/scoring.ts`).

## Findings

- **S-4 (Medium):** economics not evidenced (provisional seed counts and bands; no committed fixed-seed variety response).

## Stage verdict

**Partial.** Technical durability and accounting are supported; **economic viability is not evidenced**. No fixed-seed 365-day run was executed, so terminal-state reachability is reasoned from source, not probed.
