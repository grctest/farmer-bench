# Stage 1 - Orientation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/machinery.ts#machineryToolEntries` status branch (825, 1601-1606), `src/farmbench/engine/observe-views.ts` (1883), `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`.

## What works

Before a decision the agent can read, from state:

- `estimatedAgeYears: machineAgeYearsAt(machine, state.clock)` on the machinery status (`machinery.ts:825`);
- `fullConditionValueCents`, `conditionAppliedCents` and `ageYears` on the sale/quote read (`machinery.ts:1601-1606`);
- `quoteCents: realisticResaleValueCents(machine, machine.condition, clock)` in the equipment desk projection (`observe-views.ts:1883`);
- condition and engine hours on every machine record, plus `MACHINE_LAY_UP_NOTICE` for seasonal lay-up.

## What is broken

Nothing at this stage. The readout and the write paths share `fullConditionValueCents` as basis; only the age basis differs between read and NAV write (stage 5).

## Fix

None required here.
