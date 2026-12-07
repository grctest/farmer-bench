# Verification - frost, winterisation and burst pipe

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe was authorized; no `bun test`, no
  full check chain, no live model provider, no lat CLI).

## What I verified (source-verified)
- `WINTERISATION_DEADLINE_DAY = 280`, `WINTERISATION_COST_CENTS = 6_000`,
  `BURST_PIPE_REPAIR_COST_CENTS = 65_000`, `BURST_REPAIR_WINDOW_DAYS = 21`,
  `FROST_PROTECTION_COST_CENTS = 18_000` and the frost survival cap (0.85/0.70).
- `winterisationStatus`, `burstPipeOutcome`, `applyBurstToField`, `burstActive`,
  `clearBurstFromField`, `applyBurstFromField`/`pipeBurstIrrigationGate`,
  `applyWinteriseCompletion`, `frostPlantingGate`, `frostProtectionOutcome`,
  `frostGuardActiveOn`, `fieldWaterBudgetView` in `engine/water-rights.ts`.
- Shared burst gate between `checkIrrigationFeasibility` and settlement; all seven
  rejection codes present and non-destructive.
- Night burst write is sole stamp writer (`agronomy.ts:2127-2136`); billing is once
  (`settleAgronomyCharges`, marker `burstCostPosted`); `repair_burst_pipe` is cost-once.
- Winterisation tool posts 6,000 c once and rejects already-winterised / no-system /
  insufficient funds (`registry-work-orders.ts:2277-2427`).
- Frost arm tool, capacity cap 4, Night resolution against seeded `tMinC`, guard not
  overwritten when stronger.
- `fieldWaterBudgetView` is called at `observability.ts:597` (contradicts the "no
  caller" premise).

## What I could not verify
- Exact mm-level drainage/irrigation interaction magnitude (not re-probed).
- Per-source electricity tariffs from `water.json` (not re-read in full).
- Realized yield/economic effect of frost guard or burst outage over a season
  (requires a run; not authorized).
- Dispatcher success of each tool path (source-only audit cannot prove it).

## Commands / queries used
- `grep -rn "<symbol>" src/farmbench --include=*.ts` for each named helper and stage
  symbol; `grep -n "export function|export const|export interface|export type"` on
  `water-rights.ts` and `water-operations.ts` to enumerate the surface.
- Direct file reads of `engine/water-rights.ts`, `engine/water-operations.ts`,
  `engine/agronomy-field-weather.ts`, `engine/agronomy-charges.ts`, `engine/agronomy.ts`,
  `catalog/water.ts`, `tools/registry/{water,water-operations,infrastructure,field-work,observability}.ts`,
  `tools/registry-work-orders.ts`, `tools/registry-work-order-planting.ts`,
  `lat.md/land-water.md`.
- `rg` was unavailable in the environment; the grep tool was used instead.

## Evidence-class summary
- source-verified: majority of claims.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: prior finding ids only (WF-01), re-derived from source before use.
