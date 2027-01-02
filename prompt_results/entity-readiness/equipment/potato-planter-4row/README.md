# Potato planter (4-row) — individual-entity audit

Audit of the single machine `potato_planter_4row` under
`prompts/plan-prompt/equipment-28-potato-planter-4row.md`. Re-derived from the
current `src/` and `lat.md/` tree on 2026-12-29.

## Overall verdict

**Implemented and verified (2027-01-02).** All six findings from the 2026-12-29
source audit — two Medium (F-01 leased planter calibration, F-02 worn-implement
rate scaling) and four Low (F-03 zone stand parity, F-04 breakdown notice,
PLANTER-01 effective work-order rate, F-05 catalog planting-window guard) — are
now in the tree and covered by regression tests in
`tests/unit/entity-readiness/equipment-potato-planter-4row-implementation.test.ts`.
No finding is left Blocked and none is left partially implemented.

- **Technical support:** the end-to-end planter loop is present, the two Medium
  defects are fixed, and the four Low defects are fixed. No Critical or High
  findings were established.
- **Economic result:** **not verified** by a fixed-seed 365-day run; this pass
  adds source/unit-level regression tests only. No profitability claim is made.

The original audit verdict (2026-12-29) was "partially functional
(source-verified; runtime not probed)" with findings F-01..F-05 and PLANTER-01
open; that audit evidence is kept intact below and in the stage documents.

## Evidence classes

- **source-verified** — every claim below was checked against the current tree.
- **runtime-probed** — unit/regression tests only (no fixed-seed dispatcher
  probe was run).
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