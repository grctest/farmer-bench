# Findings and fixes - field worker

## FW-A1 - Ramp multiplier is charged in hours, so it is invisible in cash until payroll (Medium)

- Evidence: onboarding multiplier 1.25 (`src/farmbench/engine/labour-ramp.ts:21`, `:93`) and vague 1.5 (`src/farmbench/engine/task-assignments.ts:197`, `:1049`) stretch the hours booked, but no line item labels the inefficiency; the agent sees only a larger hour figure.
- Fix: expose `rampHoursMultiplier` and `vagueMultiplier` on the assignment result and the labour status.
- Positive regression: a ramping worker's assignment reports the 1.25x multiplier and the extra hours.
- Negative regression: a post-ramp assignment reports 1.0.

## FW-A2 - Soil-test latency is not surfaced as a countdown (Medium)

- Evidence: `soil_test` writes a record (`src/farmbench/tools/registry/field-work.ts:1033-1175`) and a separate helper answers availability, but the result of the call does not include the due day in the handler path audited.
- Fix: include `resultDueDay` in the `soil_test` result and the field observation.
- Positive regression: after a test the status shows day due and blocks premature reads.
- Negative regression: a matured test reads without delay.

## FW-A3 - Prior caveat FW-01 not re-confirmed (Low, historical)

- Evidence: the prompt records an inverted `soil_test` enabling tool; this pass did not locate it in `field-work.ts`, so it is recorded as historical rather than current.
- Fix: re-probe the exact refusal path and correct the enabling tool if reproduced.
- Positive regression: refusal names the true enabling tool.
- Negative regression: successful test unchanged.
