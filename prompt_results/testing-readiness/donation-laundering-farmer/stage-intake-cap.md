# Stage: daily intake cap

Path: repeat donations to exhaust the food bank's daily allowance. Design
authority: `lat.md/community-welfare.md#Food-bank donation outlet`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `donate`, and `get_community` reports `dailyCapUnits`/remaining (`registry/community.ts:481-488` → `engine/community.ts:539-547`). |
| Reachable | yes | Cap constant `src/farmbench/engine/state/community-state.ts:58` = 1,000. |
| Executed | yes (source) | Product branch `registry/community.ts:1408-1422`; cash branch converts cents to units and checks `:1509-1526`. |
| Effective | yes | `quantity > remaining` (product) or `intakeUnits > remaining` (cash) returns `INTAKE_CAPACITY_EXCEEDED`. |
| Observable/recoverable | yes | Rejection carries remaining units, `nextWindow` and `enablingTool: end_day`. |
| Settled/durable | yes | Remaining units persist and are reset each Night by `resetFoodBankIntake` (`finance/lifecycle-night.ts:29`). |
| Repeatable/economical | yes | Per-day allowance restored; `assertFoodBankIntake` pins `dailyCapUnits` to the constant. |

## Per-stage trace

- Handler: cap checks in `donate.invoke`.
- Engine: `src/farmbench/engine/community.ts#resetFoodBankIntake`; constant in
  `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS`.
- Invariant: `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake`.
- Source symbol: `FOOD_BANK_DAILY_INTAKE_CAP_UNITS`.
- Evidence class: source-verified.

## Assessment

Fully functional. Note the cash intake uses `Math.ceil(amountCents / rate)`,
which is conservative (never under-counts units). No finding.
