# Stage 8 — Evidence and settlement (verdict)

Final determination for "owner hours and injury bound off-farm work and its settlement".

## Evidence standard applied

**No fixed-seed probe was run**: `bun` is unavailable in this shell, so no observed healthy-vs-injured cash delta or response code is claimed. The refusal codes above are read directly from the handler's early returns.

## What works

- Observation publishes owner injury/illness, hour budget and enabling tool (`observe.ts:2609-2642`; `ownerStatusPayload:433-467`).
- `ownerHourConflict` is applied at the acceptance boundary (`finance.ts:2095-2106`); hours beyond the 12-hour budget are refused with `CAPACITY_EXCEEDED` and no posting.
- `offFarmWageCents` zeroes the wage for an unavailable owner (`ancillary-income.ts:98-107`).
- An unavailable owner's wage-only call is refused before any ledger write (`finance.ts:1959-1968`).

## What does not work

1. Two owner-availability predicates disagree for cleared illness/convalescent injury (`wellbeing-system.ts#isOwnerUnavailable` vs `owner-health.ts#isOwnerAvailableForWork`).
2. The unavailable wage-only refusal code is `OWNER_CAPABILITY_BLOCKED`, not the expected `CAPACITY_EXCEEDED`.
3. Custom work with explicit `ownerHours: 0` bypasses the zero-hour conflict and still posts cash.

## Overall verdict

**The narrow systems lens partly holds.** Wage work is genuinely bounded and settled, but the stated cross-domain contract (one availability authority, one refusal code, zero earnings while unavailable) is not met for all call shapes.
