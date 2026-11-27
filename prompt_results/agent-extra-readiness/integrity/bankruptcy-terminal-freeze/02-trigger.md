# Stage 2 — Trigger

**Design claim.** `lat.md/finance.md#Obligations, tax, and bankruptcy`: `bankruptcyReason` is the authoritative terminal failure check shared by snapshots, dispatcher and scoring.

**Source-verified implementation.** `src/farmbench/engine/scoring.ts#bankruptcyReason` (`:1422-1440`) returns the first applicable reason in a fixed order:
1. `defaultedLoanId !== undefined` → `loan_default`;
2. `mandatoryPaymentFailure !== undefined` → `payment_failure_cascade`;
3. `insolventDays >= 3` → `insolvent`;
4. `cashCents < -200000 && debtCents >= operatingLineCents && negativeCashDays >= 5` → `persistent_negative_cash`;
5. otherwise `null`.

`isBankrupt` (`:766-768`) is a thin `bankruptcyReason(state) !== null` alias.

**Live callers.** `runner/dispatcher.ts:1143` (guard), `runner/dispatcher-scripted.ts:93`, `runner/scripted.ts:423,895`, `runner/lifecycle-drivers.ts:1172,1204,1475`, `runner/personas.ts:455`, `engine/facade.ts:311` (endPhase halt) and `:375` (nav basis), `engine/observe.ts:2467`. The night finance composer seeds the fields it reads (`finance-night.md:46`: `covenantsNight` promotes `mandatoryPaymentFailure` candidate).

**What works.** One function decides bankruptcy everywhere; no second threshold table was found. `tests/unit/scoring/nav-basis.test.ts:26-41` constructs an unambiguously bankrupt state via `defaultedLoanId` and asserts `bankruptcyReason(terminal) !== null`.

**What is broken/missing.** The trigger fields are scattered on `state.finance` and maintained by several Night helpers; a missed write could delay bankruptcy without any single authority noticing. No runtime probe was run.

**Fix.** Centralize writes to `defaultedLoanId`/`mandatoryPaymentFailure`/`insolventDays`/`negativeCashDays` behind one helper that also calls `bankruptcyReason`, and add an invariant that these counters are non-negative.

**Evidence class:** source-verified. No runtime probe run.
