# Verification - large crew / multi-foreman farmer

## Checked this session (source-verified)

- `src/farmbench/engine/delegation.ts:34-41` spans 10/5 and `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9`; `:57-100` `canSupervise`, `spanFor`; `:167-195` hierarchy validation; `:266-330` `verifyTask` (haul branch enforces `managerFor`); `:660-674` `FOREMAN_TASK_ALLOWLIST`; `:823-866` `delegateWorkOrder`.
- `src/farmbench/tools/registry/delegation.ts:80-110` outcome coercion and reviewer defaulting.
- `src/farmbench/engine/workforce.ts:68` `MAX_SPEND_AUTHORITY_CENTS = 10_000_000`, `:891` cap enforcement.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- Hiring/payroll/Night passes were traced from lat.md owners and registry symbols rather than read line by line.
- No crew-heavy 365-day run.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
