# 04 — Scheduling, capacity and intake limits

**Scope.** Bounded intake, windows, integer conservation, replay protection and
Night durability.

**Stage verdict: Partially functional** (source-verified; FB-M3 and FB-L1).

## Trace

| Element | Exact source |
|---|---|
| Capacity authority | `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS` = 1,000 units; `#FOOD_BANK_INTAKE_PHASES` = morning/afternoon/evening |
| Window enforcement | `donationPreconditions` in `registry/community.ts` (phase not in list → refusal) |
| Capacity enforcement | product branch: `quantity > remainingUnits` → `INTAKE_CAPACITY_EXCEEDED` with `remainingUnits`, `nextWindow: 'next day after end_day'`, `enablingTool: 'end_day'`; cash branch: `intakeUnits = ceil(amountCents / FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT)` (100 c/unit), same code and payload |
| Accounting | `commitDonation` decrements `remainingUnits` by units consumed; invoice/inventory only reduced on accept |
| Night reset | `src/farmbench/engine/community.ts#resetFoodBankIntake` called from `src/farmbench/engine/finance/lifecycle-night.ts#communityComplaintsNight`; restores `remainingUnits` to 1,000 while keeping `donations` and `donationStandingPoints` |
| Integer quantities | `Number.isSafeInteger(quantity) && quantity > 0` in the handler; inventory quantity reduced by exactly `quantity` |
| Replay guard | `deriveDonationTransferId` → `donation-<year>-<day>-<neighbour>-<sourceId>`; `donationPreconditions` scans receipts → `DUPLICATE_DONATION`; `assertFoodBankIntake` refuses duplicate ids |
| Invariants | `assertFoodBankIntake`: `dailyCapUnits === FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, `0 <= remainingUnits <= dailyCapUnits`, `resetDay` 1..365, unique receipts, `donations.length <= 10_000`, `donationStandingPoints` per id integer 0..100 |
| Persistence | `extendedSystems.foodBank` on `FarmState`; survives Night and year boundaries |

## Evidence matrix

| Claim | Class |
|---|---|
| Daily intake is capped and published | source-verified |
| Over-cap refused non-destructively with recovery hint | source-verified |
| Phase window is M/A/E | source-verified |
| Night restores capacity and keeps history | source-verified |
| Replay with changed quantity is refused | source-verified |
| Receipts grow without bound and can trip the invariant | source-verified (FB-M3) |
| Night phase refusal uses capacity code | source-verified (FB-L1; defensive) |

## Findings

FB-M3 (unbounded receipts), FB-L1 (phase code).
