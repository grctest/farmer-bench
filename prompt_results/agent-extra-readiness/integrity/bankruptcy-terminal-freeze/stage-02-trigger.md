# Stage 2 - Trigger

Can the run reach a state where `bankruptcyReason` returns a reason, and is it surfaced?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Reason order is fixed and total | Yes | `src/farmbench/engine/scoring.ts:1516-1534` | source-verified |
| Night increments the day counters | Yes | `src/farmbench/engine/finance/lending-night.ts:189-204` | source-verified |
| Reason is exercised by a committed spec | Yes | `tests/unit/scoring/nav-basis.test.ts:30-41` | committed-artifact |
| Agent can see the trigger | Yes | `get_insolvency_status`, forced-window deadline | source-verified |

## Per-stage trace

- **Tool/schema**: trigger is state-driven; no tool is required to enter bankruptcy.
- **Registration/availability**: n/a.
- **Handler**: `bankruptcyReason` returns the first of `loan_default`, `payment_failure_cascade`, `insolvent` (3 negative-NAV days), `persistent_negative_cash` (5 days below -200000 with debt at the line) (`src/farmbench/engine/scoring.ts:1517-1532`).
- **Engine mutation**: `covenantsNight` updates `negativeCashDays`/`insolventDays` and promotes `mandatoryPaymentFailure` (`src/farmbench/engine/finance/lending-night.ts:182-205`).
- **Scheduler/Night caller**: `covenantsNight` is part of the Night finance composer.
- **Persisted state/invariants**: the counters live on `finance`; `assertStateInvariants` runs at validated ticks.
- **Observation/alert**: once imminent or reached, `forcedWindowDeadline` emits `affectedIds` (`nav:insolvent:<n>`, `cash:negative:<n>`, loan/payment ids) and `severity:'high'`.
- **Ledger/NAV**: the reason is derived from finance state and NAV, not from any caller-supplied flag.
- **Source symbol**: `src/farmbench/engine/scoring.ts#bankruptcyReason`, `src/farmbench/engine/finance/lending-night.ts#covenantsNight`.
- **Evidence class**: source-verified; committed-artifact for the unit fixture.

## What works

Every trigger is derived from persisted state. The committed spec constructs a defaulted-loan terminal state and asserts `bankruptcyReason(terminal) !== null` (`tests/unit/scoring/nav-basis.test.ts:39`). The agent sees the imminent/acutal trigger through both the deadline list and `get_insolvency_status`.

## What is broken or missing

None found for this stage.

## Fix

None.
