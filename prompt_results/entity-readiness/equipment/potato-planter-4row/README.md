# Potato planter (4-row) — individual-entity audit

Audit of the single machine `potato_planter_4row` under
`prompts/plan-prompt/equipment-28-potato-planter-4row.md`. Re-derived from the
current `src/` and `lat.md/` tree on 2026-12-29.

## Overall verdict

**Partially functional** (source-verified; runtime not probed).

- **Technical support:** the end-to-end planter loop is present in source, with
  two Medium defects (a leased planter arrives uncalibrated; a worn planter's
  condition does not slow the pass) and four Low defects/caveats.
- **Economic result:** **not verifiable** from source alone. No fixed-seed
  365-day run was executed, so no profitability claim is made.

## Evidence classes

- **source-verified** — every claim below was checked against the current tree.
- **runtime-probed** — none (no fixed-seed dispatcher probe was authorized for
  this pass).
- **committed-artifact / historical** — prior reports were not used to establish
  current status.

## Persona record (fixed for any future probe)

- Seed `farmbench` (engine default, published via `publishWeatherSeed`), ruleset
  `standard`, opening scenario standard starting state, horizon 1 × 365-day crop
  year + 1 repeat year.

## Stage documents (one per §3 stage)

1. [01-identity-catalog.md](01-identity-catalog.md) — identity, catalog, discovery
2. [02-acquisition-lead-used.md](02-acquisition-lead-used.md) — buy/lease, 28-day lead, used condition
3. [03-work-enabled-compatibility.md](03-work-enabled-compatibility.md) — crop scope, tractor/operator, capacity
4. [04-field-conditions.md](04-field-conditions.md) — mud/frost/soil/stone, wear and grounding
5. [05-settings-calibration.md](05-settings-calibration.md) — planter calibration, 2200 lb/ac, 200 lb/ac N
6. [06-operation-capacity-refuel.md](06-operation-capacity-refuel.md) — seed buffer, diesel, reserve, capacity
7. [07-wear-service-breakdown.md](07-wear-service-breakdown.md) — wear formula, service clocks, breakdown
8. [08-repair-parts.md](08-repair-parts.md) — quote, downtime, express, yard repair
9. [09-winter-layup-cold-start.md](09-winter-layup-cold-start.md) — lay-up, cold exposure, cold start
10. [10-enterprise-interaction.md](10-enterprise-interaction.md) — potato stand, N, blight, quality
11. [11-resale-auction-nav.md](11-resale-auction-nav.md) — resale, auction, fees, NAV
12. [12-failure-modes-recovery.md](12-failure-modes-recovery.md) — guards and recovery
13. [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md) — economics, invariants, repeatability

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [verification.md](verification.md) — source-anchor and reference verification ledger

## Method

- Read first: `lat.md/machinery-labor.md`, `scheduler.md`, `crops.md`,
  `crop-operations.md`, `catalog-domains.md`, `nutrient-herd-detail.md`,
  `land-water.md`, `weather.md`, `finance.md`, `events-markets.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`,
  `README.md`, `CHANGELOG.md`, plus `src/farmbench/catalog/seed-populations.ts`.
- Traced each stage from `TOOL_REGISTRY` → schema → handler → engine mutation →
  scheduler/Night → observation → ledger/scoring → invariants.
- No `bun test`, no full check chain, no live provider, no fixed-seed dispatcher
  probe. No source, test, catalog, config or `lat.md/` file was modified.