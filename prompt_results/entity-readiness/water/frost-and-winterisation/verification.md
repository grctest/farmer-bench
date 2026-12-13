# Verification - frost, winterisation and burst pipe

## Fixed evidence setup
- Seed: 42
- Ruleset: current (standard)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** - no dispatcher probe was authorized, no
  `bun test`, no full check chain, no live model provider.

## Read first
`lat.md/land-water.md`, `catalog-domains.md`, `weather.md`, `crops.md`,
`information-programs.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`,
`tool-domains.md`, `tool-plumbing.md`, `invariants.md`, root `README.md` and
`CHANGELOG.md`. Test sections under `lat.md/tests/**` were excluded.

## What was verified from source
- Hazard constants and state: `WINTERISATION_DEADLINE_DAY = 280`,
  `WINTERISATION_COST_CENTS = 6_000`, `BURST_PIPE_REPAIR_COST_CENTS = 65_000`,
  `BURST_REPAIR_WINDOW_DAYS = 21`, `FROST_PROTECTION_COST_CENTS = 18_000`,
  `WINTERISATION`/burst field seams (`engine/water-rights.ts:951-1191`,
  `engine/state/field-state.ts:213-272`).
- One shared burst gate: `checkIrrigationFeasibility:658` and
  `applyIrrigateCompletion:1692` both call `applyBurstFromField`.
- Night is the sole burst-stamp writer (`engine/agronomy.ts:2134-2147`); the
  bill posts once (once-key `engine/agronomy-charges.ts:12-23,78-81` + marker
  `burstCostPosted`); `repair_burst_pipe` cannot double-charge
  (`tools/registry/infrastructure.ts:626-729`).
- Winterisation tool and completion stamp
  (`tools/registry-work-orders.ts:2277-2427`,
  `engine/crop-completion.ts:1715-1717`).
- Frost arm tool validates eligibility (`tools/registry/water-operations.ts:104-163`),
  Night resolves against seeded `tMinC` with a capacity of 4
  (`engine/water-operations.ts:344-512`).
- Guard reaches the kill gate and thermal quality (`engine/agronomy.ts:1818-1832`,
  `:1981-1988`, `engine/crop-kill-gates.ts:198-201`).
- `fieldWaterBudgetView` has a live read-only caller
  (`tools/registry/observability.ts:637`); `frostGuardActiveOn` is called at
  `engine/water-operations.ts:456` and `tools/registry/water-operations.ts:378`.

## What could not be verified
- Dispatcher success of each tool path (no runtime probe).
- Realized season yield/economic effect of the frost guard, the burst outage or
  winterisation (requires a run).
- Exact mm-level drainage/irrigation interaction magnitude.
- Whether the catalog would ever ship a `reclaimed` source (only two sources
  exist today).

## Commands / queries used
- `grep -rn "<symbol>" src/farmbench --include=*.ts` for each named helper
  (`frostPlantingGate`, `frostProtectionOutcome`, `frostGuardActiveOn`,
  `burstPipeOutcome`, `burstUntilDay`, `burstCostPosted`, `waterStressFactor`,
  `pivotUniformityPct`, `fieldWaterBudgetView`, `settleAgronomyCharges`, ...).
- `grep -n "export function|export const|..." engine/water-rights.ts` to
  enumerate the surface.
- Direct reads of `engine/water-rights.ts`, `engine/water-operations.ts`,
  `engine/agronomy.ts`, `engine/agronomy-field-weather.ts`,
  `engine/agronomy-charges.ts`, `engine/tile-drainage.ts`,
  `engine/crop-kill-gates.ts`, `catalog/water.ts`,
  `tools/registry/{water,water-operations,infrastructure,field-work,observability}.ts`,
  `tools/registry-work-orders.ts`, `tools/registry-work-order-planting.ts`.

## Evidence-class summary
- source-verified: all claims in the stage documents and findings.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: prior finding ids (WF-01, FW-01..FW-04) were re-derived from
  current source before reuse; FW-01 (new medium) and FW-06..FW-09 are new.
