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


## Implementation verification (2026-12-30)

Commands run against the current working tree (targeted only):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-planter-16row.test.ts` | 27 pass, 1 fail (P16-12 pre-existing provider-schema alias test; unrelated to F-P16-01..09) |
| `bun test tests/unit/entity-readiness/equipment-planter-16row.test.ts -t "F-P16-01"` | pass — worn planter scales plant rate |
| `bun test tests/unit/entity-readiness/equipment-planter-16row.test.ts -t "F-P16-02 a leased"` | pass — leased planter carries `calibrationDays.planter` |
| `bun test tests/unit/entity-readiness/equipment-planter-16row.test.ts -t "F-P16-07"` | pass — underpowered tractor returns `requiredPowerHp: 150`, `offeredPowerHp: 75` |
| `rg AUCTION_HOURS_SCALE src/` | no hits — dead auction constants removed |
| `rg zoneStandPlanterParity src/` | live callers in `crop-zones.ts:677`, `crop-zone-commit.ts:2018` |

Additional runtime evidence in the same test file: F-P16-03 coulter residue
credit (positive and clean-ground negative), F-P16-04 9 ac/h seed buffer
readout, F-P16-09 same-day `ALREADY_CALIBRATED` idempotency.

Environment notes: `bun run` script probes were abandoned as environment-limited
(module graph startup exceeded 90 s); all verification was done with targeted
`bun test` runs. No whole-repo type check, full suite, build, or golden
regeneration was run.

## Post-implementation audit re-expression (2027-01-02)

The opening fleet now ships calibration-stamped (planter-8row F-04 NEW-CAL-DEBT), so
`P16-03` and `F-P16-09` must age the planter stamp before a fresh calibration. Both
tests set `calibrationDays = { planter: -400 }` (outside the 365-day interval) and then
assert the existing contract unchanged: `calibrate_equipment` returns `OK` on an overdue
planter and `ALREADY_CALIBRATED` on a same-day repeat with no extra owner hours.
`bun test tests/unit/entity-readiness/equipment-planter-16row.test.ts` -> 27 pass, 1 fail
(pre-existing P16-12 provider-schema alias).
