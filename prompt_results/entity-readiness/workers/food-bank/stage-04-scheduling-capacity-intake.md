# Stage 4 — Scheduling, capacity and intake limits

## Claim under audit

Is intake capacity bounded and enforced for both product and cash donations, replay-safe, integer-conserved and durable across Night passes?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS:58` | source-verified | 1000 units/day |
| `tools/registry/community.ts:1251-1265` | source-verified | product branch rejects `quantity > remainingUnits` with `enablingTool: end_day` |
| `tools/registry/community.ts:1338-1366` | source-verified | cash branch passes `unitsConsumed: 0`; no cap check |
| `engine/community.ts#deriveDonationTransferId` (`:248+`) | source-verified | replay id from clock/neighbour/source; quantity/amount cannot forge a second gain |
| `engine/state/invariants-community.ts#assertFoodBankIntake:81-121` | source-verified | cap constant, receipt count, donation points validated |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Reachable | `donate` product | phase in `FOOD_BANK_INTAKE_PHASES` | remainingUnits debited | reset each Night | intake state + invariant | `nextWindow` in rejection | +8 standing once | `community.ts:1251-1265` | source-verified |
| Gap | `donate` cash | same phases | cash debited, 0 units | reset each Night | receipt persisted | none | +≤12 standing, uncapped | `community.ts:1338-1366` | source-verified (gap) |
| Durable | replay attempt | `DUPLICATE_DONATION` at `:199-207` | no mutation | n/a | receipts survive tick | specific code | no second gain | `community.ts:198-207` | source-verified |

## Verdict

**Partially functional.** Product capacity, replay and invariants are real; cash gifts bypass the cap (**FB-02**). Runtime not re-probed.

## Regression scenarios

Positive: a 25,000¢ gift within published cap posts one charity debit and one gain. Negative: a beyond-cap cash gift must return `INTAKE_CAPACITY_EXCEEDED` after FB-02; a replay returns `DUPLICATE_DONATION`.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
