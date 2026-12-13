# Verification - pivot / water right / field seam

## Fixed evidence setup
- Seed: 42
- Ruleset: current (standard)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** - no dispatcher probe authorized, no `bun test`,
  no full check chain, no live model provider.

## Read first
All non-test `lat.md/*.md` (especially `land-water.md`, `precision-agronomy.md`,
`tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scoring.md`,
`finance-night.md`, `invariants.md`) plus root `README.md` and `CHANGELOG.md`.

## Verified from source
- `checkIrrigationFeasibility` (`engine/water-rights.ts:643-779`) rejects
  burst/no-right/saturated/bare-below-wilting/acreage/volume/well-capacity with
  non-destructive codes; shared by irrigate/schedule/fertigation through
  `assertIrrigationOrderGates` (`tools/registry/field-work-irrigation-gates.ts:32-143`).
- `applyIrrigateCompletion` (`water-rights.ts:1670-2035`) is the settlement
  writer: one right increment, one irrigation event and one utilities/cash
  posting; zone settlement via `settleVariableIrrigation`
  (`engine/variable-irrigation.ts:100-124`) and `MAX_VRI_ZONES`.
- `pivotUniformityFactor` (`water-rights.ts:907-925`), `servicePivot`
  (`engine/water-operations.ts:633-696`), machinery capability refusal
  (`engine/scheduler/machine-capability.ts:111-128`).
- `fieldWaterBudgetView` (`water-rights.ts:2118-2194`) is read-only and called
  by `get_field_status` (`tools/registry/observability.ts:637`).
- Water-right NAV `scoring.ts:369`, `:413-428`, `:850`; no pivot NAV bucket.

## Could not verify
- Dispatcher success of each action (no runtime probe).
- Realized yield/economic effect of the seam (needs a run).

## Commands
`grep -rn "<symbol>" src/farmbench --include=*.ts` for every named helper;
direct reads of `engine/water-rights.ts`, `engine/water-operations.ts`,
`engine/variable-irrigation.ts`, `engine/sensor-irrigation.ts`,
`engine/scoring.ts`, `tools/registry/{water,water-operations,field-work,observability,machinery-logistics}.ts`,
`tools/registry-work-orders.ts`, `engine/scheduler/machine-capability.ts`.

## Evidence classes
source-verified: all stage claims and findings. committed-artifact: none.
runtime-probed: none. historical: none relied on.
