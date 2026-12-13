# Harvest-logistics farmer - agentic readiness audit (re-run)

Source-only audit of the harvest-operations-coordinator persona (grain-cart
assignment, custom crews, contractor market, straw fate) against current
source. No runtime probe was run.

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Verdict

**Partially functional.** Technical support and economics are reported
separately.

- **Technical support:** the tools exist and route to real handlers, the
  contractor market is regional and reputation-aware with Night settlement, and
  a booked crew now gates hand harvest. But two advertised coordination levers
  are inert: cart assignment produces only an alert (never throughput), and
  straw fate is stored but consumed by nothing. Custom-crew booking also charges
  cash without becoming scheduler capacity, and the same hand-harvest labour is
  charged again at completion.
- **Economic viability:** **not established**. No fixed-seed 365-day run exists
  in this re-run.

## Documents

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation reads |
| [stage-2-grain-carts.md](stage-2-grain-carts.md) | Grain carts and starvation |
| [stage-3-custom-crews.md](stage-3-custom-crews.md) | Custom crews vs contractor market |
| [stage-4-standing-effects.md](stage-4-standing-effects.md) | Reputation and community |
| [stage-5-straw-fate.md](stage-5-straw-fate.md) | Straw fate |
| [stage-6-cost-settlement.md](stage-6-cost-settlement.md) | Cost settlement and ledger |
| [stage-7-profit.md](stage-7-profit.md) | Profit, repeat, durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, fixes, regressions |
| [verification.md](verification.md) | Verified/not verified, queries, limits |

## Evidence labels

`source-verified`, `committed-artifact`, `runtime-probed`, `historical`. Every
claim here is `source-verified` unless stated otherwise.

## Prior-finding status re-derived from source

- V33-01 (cart starvation alert-only) - **still open**: no consumer of cart
  records outside alerts/observation (grep `harvestLogistics|starvationRisk`).
- V33-02 (crew booking gates hand harvest) - **verified**: 
  `handHarvestCrewCovers` gates the harvest order
  (`src/farmbench/tools/registry-work-order-harvest.ts:173-190,579-608`).
- V33-03 (straw fate unreachable and unconsumed) - **partially re-derived**:
  `manage_harvest action=straw` is reachable and writes `field.strawFate`
  (`src/farmbench/engine/harvest-logistics.ts:207-224`), but no engine reader
  consumes it beyond display (`observe-views.ts:2854`).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 2 |
| Low | 2 |
