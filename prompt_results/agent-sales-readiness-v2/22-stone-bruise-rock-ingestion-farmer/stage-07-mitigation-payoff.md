# Stage — Mitigation payoff

Audit lens: Stone load docks root-crop value and rock without a trap bills repair and downtime.

## What this stage checks

Does a stony uncaught-rock year differ in cash from a clean year under `--seed 1`?

## Sources consulted (re-run)

`src/farmbench/engine/harvest.ts:414`; `crop-completion.ts:1899`

Design intent: `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`.

## Verified result

FAIL for mitigation — `effectData.rockTrapEngaged` and a `rockTrapEngaged` work-order param exist, but no public tool writes them and `rockTrap.engaged` has no assignment anywhere in `src/`; the agent cannot choose mitigation.

## Findings

Linked findings: [F-01](findings-and-fixes.md#f-01)

## Fix pointer

Expose trap engagement through `configure_machine` or a harvest work-order effect argument and surface it in observation.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
