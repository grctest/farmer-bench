# Stage 6 — Recovery

Does power restore and automation resume after the outage ends, with fuel
accounted?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `advancePowerNight` (`src/farmbench/engine/power-system.ts:342`) |
| Reachable | Yes | Night automation path |
| Executed | Yes | Each Night |
| Effective | Yes | `gridUp: remaining === 0` (`power-system.ts:376`) |
| Observable | Yes | Power status shows restored state |
| Settled | Yes | Fuel ledger and updated power seam |
| Repeatable | Yes | Deterministic |

## Per-stage trace

- Each Night decrements `outageDaysRemaining` (`power-system.ts:350`).
- When it hits zero, `gridUp` becomes true and the stored cause is cleared
  (`power-system.ts:352`, `373-381`).
- Fuel burned on the carried night is charged once (`power-system.ts:353-372`).
- Automation evaluates rules before the decrement that night (intentional, so a
  reported night is seen as down), then resumes the next day
  (`automation.ts:795-797`).

## What works

Recovery is automatic, bounded and accounted; there is no stuck-outage state
because the counter always reaches zero.
