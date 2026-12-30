# Verification and evidence record

Audit date: 2026-12-29. Method: source-only re-derivation against the current
working tree. **No runtime probe was executed** (no `bun test`, no live model
provider, no fixed-seed dispatcher run). Pass `prompts/plan-prompt/equipment-15-planter-16row.md`
was read in full.

## Evidence-class legend

- `source-verified` — read directly from `src/` in this pass.
- `committed-artifact` — an existing checked-in artifact (none relied on here).
- `runtime-probed` — none. No runtime claims are made.
- `historical` — prior reports; only used as a pointer, never to establish current status.

## Probe configuration (recorded, not executed)

- Seed: `planter-16row-audit-2026`
- Ruleset: `standard`
- Opening scenario: `standard`
- Horizon: 365 days

## Anchor sweep

Prompt-cited `src/...ts#symbol` anchors: **42**. All 42 resolve to a file and a
symbol occurrence in that file. No cited source file is missing.

Four of the 42 anchors are **file-private helpers** (present, called internally
but not exported by name):

- `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`
- `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`
- `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`
- `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`

These are live internal seams reached through the machinery system, not dead
code; the non-export status is expected and is not a defect.

## Zero-caller exports observed in this pass

| Symbol | File | Callers (files) |
|---|---|---|
| `zoneStandPlanterParity` | `src/farmbench/engine/crop-zones.ts` | 1 (declaration only) |
| `AUCTION_HOURS_SCALE` | `src/farmbench/engine/machinery.ts` | 1 (declaration only) |
| `AUCTION_AGE_DEPRECIATION_PER_YEAR` | `src/farmbench/engine/machinery.ts` | 1 (declaration only) |
| `AUCTION_MIN_AGE_FACTOR` | `src/farmbench/engine/machinery.ts` | 1 (declaration only) |

Recorded as F-P16-06 and F-P16-05.

## Confirmed-live controls (spot-checked callers)

| Control | Callers (files) | Outcome |
|---|---|---|
| `coldStartFailureRisk` | 5 | live in machinery system |
| `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` | 2 | enforced (six-night cap present) |
| `machineColdExposureLossPct` | 2 | live, 8% cap |
| `planterSeedErrorPct` | 3 | consumed by plant completion |
| `unevenEmergencePenaltyPct` | 6 | consumed by plant completion |

## Resolved items re-checked (not re-reported)

- `recommendationId` accepted in `buy_machine` via
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- `lay_up_machine` is provider-visible with explicit codes and one 8,500 c line.
- `assertStateInvariants` runs on post-invoke state in `runner/dispatcher.ts`.
- `applyMachineOdometer` runs unconditionally in the Night pass.
- Planter stand/options and the 1 h calibration cost are wired; `get_machinery_status`
  publishes working width, speed and ac/h.

## Limits of this audit

- No dispatcher probe, so no success path was executed end to end.
- Economic viability (profitability) is **not established**. Only structural
  prices, rates and consequences were verified.
- Arithmetic used above (e.g. ~1.7 M c used-basis resale) is derived from the
  source formulas and labelled as such.
