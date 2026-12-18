# Stage 4 — Scheduling, capacity and intake limits

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

The food bank has bounded intake capacity/windows; a donation beyond capacity is rejected or queued with an actionable path; lot quantities are integer and conserved; a donation cannot be replayed to double-count standing; intake state survives Night passes. Intake limits are the counterparty's scheduling and capacity.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Partial | source-verified — FB-M3 receipt bound |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Partial | source-verified — FB-M3 |
| Repeatable and economical | Partial | source-verified — FB-M3 |

## End-to-end trace

- **Public tool/action and schema.** `donate` (phase `M/A/E`); phase window published by `FOOD_BANK_INTAKE_PHASES` (`community-state.ts:61-65`). `get_community` publishes `intake.remainingUnits`/`dailyCapUnits`/reset day.
- **Registration and availability predicate.** Single order-87 community entry; no availability predicate.
- **Handler.** `donationPreconditions` checks `FOOD_BANK_INTAKE_PHASES` and phase mismatch returns `INTAKE_CAPACITY_EXCEEDED` with `enablingTool: end_phase` (321–326). Capacity check at 1452–1466 (product) and 1556–1573 (cash, `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT = 100` from line 119). Replay guard: `DUPLICATE_DONATION` on `transferId` (327–336). Quantity: `Number.isSafeInteger(quantity) && quantity > 0` (1411); inventory debit preserves `lot.quantity` integer (1482–1497).
- **Engine mutation.** `commitDonation` decrements `remainingUnits` by units consumed and appends a receipt (362–383). `resetFoodBankIntake` (`community.ts:325-341`) restores only `remainingUnits = dailyCapUnits = FOOD_BANK_DAILY_INTAKE_CAP_UNITS (1,000)`, preserving receipts and standing points.
- **Scheduler/Night caller.** `finance/lifecycle-night.ts#communityComplaintsNight` (line 24) → `finance-system.ts#createFinanceSystem` (line 159) runs each Night.
- **Persisted state and invariants.** `FoodBankIntakeState` (`community-state.ts:89-96`); `assertFoodBankIntake` requires `remainingUnits <= dailyCapUnits`, `dailyCapUnits === FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, and `donations.length <= 10_000` (`invariants-community.ts:79-99`).
- **Observation/alert.** `INTAKE_CAPACITY_EXCEEDED` reports `remainingUnits`, `nextWindow: next day after end_day`, `enablingTool: end_day`.
- **Ledger/NAV settlement.** No cash/receivable from a product gift; intake state is not a financial account.
- **Exact source symbols.** `community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, `#FOOD_BANK_INTAKE_PHASES`, `#FoodBankIntakeState`; `community.ts#resetFoodBankIntake`, `#deriveDonationTransferId`; `tools/registry/community.ts#donationPreconditions`, `#commitDonation`, `#FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`; `invariants-community.ts#assertFoodBankIntake`; `finance/lifecycle-night.ts#communityComplaintsNight`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Bounded 1,000-unit daily intake, M/A/E window | source-verified + committed-artifact | `community-state.ts:58-65`; `#donationPreconditions` 321–326, 1452–1466 | Confirmed |
| Beyond-capacity donation rejected with enabling tool | source-verified | `INTAKE_CAPACITY_EXCEEDED` at 1455/1561 with `enablingTool: end_day` | Confirmed |
| Integer, conserved quantities | source-verified | safe-integer guard 1411; debit 1482–1497 | Confirmed |
| Replay cannot double-count standing | source-verified | `deriveDonationTransferId` + `DUPLICATE_DONATION` 1430/1548/327–336 | Confirmed |
| Intake survives Night passes | source-verified | `resetFoodBankIntake` 333–340; Night caller line 24 | Confirmed |
| Receipt volume cannot break an invariant | source-derived arithmetic | `commitDonation` unbounded append vs `assertFoodBankIntake` cap 10,000 | **FB-M3** |

## Findings

FB-M3 (Critical) — see [findings-and-fixes.md](findings-and-fixes.md) for the exact cap/prune fix and regressions.

## Verdict

**Partially functional.** Capacity, phase, integer and replay gates are live and durable, but the receipt array has no retained bound and is reachable past the hard invariant. Runtime not re-probed.
