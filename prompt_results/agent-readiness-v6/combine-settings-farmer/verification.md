# Verification (V32)

## Fixed setup

- seed `42`, current ruleset, opening scenario `standard diversified farm`,
  horizon `365` days.
- Runtime: **not re-probed** (no dispatcher probe authorized; no tests/check
  chain/live provider run).

## What was verified (source-verified)

- `harvest_field` schema declares all five combine settings and aliases
  (`src/farmbench/tools/registry/field-work.ts:647-660`).
- Order creation parses and bounds them
  (`src/farmbench/tools/registry-work-order-harvest.ts:56-167`).
- Activation revalidates bounds
  (`src/farmbench/tools/registry-work-order-activation.ts:957-976`).
- Settlement consumes them once via `combineLossFromSettings`
  (`src/farmbench/engine/crop-completion-harvest.ts:832-845`) and stamps the lot
  (`:1324`); the Night fallback skips stamped lots
  (`src/farmbench/engine/machinery-system.ts:1521`).
- Header mismatch is refused at order time unless acknowledged, then priced
  (`src/farmbench/engine/harvest.ts:437-468`).
- Rock ingestion pricing exists (`src/farmbench/engine/harvest.ts:517-528`) but
  the trap is never engaged by any tool (H1).

## What was not verified

- No runtime dispatch, no 365-day run, no second harvest cycle, no terminal
  NAV/ledger observation. Economic viability unproven.

## Queries used

- `grep combineLossFromSettings|combineRotorLossPct|crackedGrainDockPct|hasCombineLossApplied`
- `grep rockTrap` (engine and tools trees)
- `grep cylinderConcaveMm|fanRpm|groundSpeedKph|rotorSpeedRpm|sieveOpeningMm` in tools
- `grep starvationRisk|strawFate` in engine/tools

## Evidence summary

Source-verified claims only; no committed artifact was needed; no historical
claim was relied on for a status. Prior-audit note V32-01 was re-derived and
found stale (L1).

## Enhancement pass

Re-verified against current source (read/grep/glob only; no bash, no tests, no
dispatcher probe; runtime not re-probed under seed 42 / current ruleset /
standard diversified farm / 365 days):

- H1: no writer of `machine.rockTrap.engaged` or `rockTrapEngaged` exists; the
  `RockTrapState` interface lives at `foundation-seams.ts:519`, the machine field
  at `land-state.ts:82`, the precedence read at
  `crop-completion-harvest.ts:857-864`, and the bruise read at `:1136-1139`.
- M1: `starvationRisk` only reaches `harvestLogisticsAlerts`
  (`harvest-logistics.ts:95-104,227-241`); `strawFate` is store/echo only
  (`field-state.ts:55`, `observe-views.ts:2037`,
  `tools/registry/harvest-logistics.ts:117-121`).
- L1: schema `field-work.ts:647-660` admits all five settings plus aliases;
  activation revalidates at `registry-work-order-activation.ts:960-976`.
- L2: `COMBINE_SETTINGS_OUT_OF_BOUNDS` at
  `registry-work-order-harvest.ts:94`; `COMBINE_SETUP_OUT_OF_BOUNDS` at `:127`
  (corrected from `:126`) and activation `:966`.
- L3: `combineSettingsInBounds` (`harvest.ts:416-432`) still ignores
  rotor/sieve; schema `field-work.ts:656-660` has no maxima for them.

Could not re-verify without runtime: loss/dockage economics of a real harvest,
second-cycle repeatability, and terminal NAV. New findings: none.

Evidence classes: all enhancement claims source-verified; 0 committed-artifact,
0 runtime-probed, 0 historical.
