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
