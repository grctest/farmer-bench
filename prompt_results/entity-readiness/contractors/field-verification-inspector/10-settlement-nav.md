# 10 — Settlement, ledger and NAV

**Stage verdict: Partial (credit unreachable).** The single clean-audit payment path is wired correctly through `postLedgerEntry`, updates cash, sets a settlement-year marker, and the scoring path would count it (`stewardshipSignals`, `traceabilityCreditCents`). But the gate can never open (FVI-01), so the payment never posts. There is no second payment path, and the settlement-year guard persists across `runTick` and the year boundary.

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `cleanAuditCreditCents`, `recordVerificationOutcome` (verification.ts); `scoreFarmRun`/`stewardshipSignals` (scoring.ts) | source-verified |
| Reachable | Fail | `auditReady` requires `chainAuditReport.traceable` which no path can make true (FVI-01) | source-verified |
| Executed | Partial | Posting branch exists and is balanced; unreachable in normal state | source-verified (no runtime probe) |
| Effective | Not functional | Cash/other_income would change by 5,000¢ if reachable; today no ledger entry ever posts | source-verified |
| Observable and recoverable | Pass | `get_verification_status` reports `cleanAuditCreditCents` and `unmetPrerequisites`; `verification.creditSettlementYearIndex` is persisted | source-verified |
| Settled and durable | Pass (shape) | Ledger entry uses `postLedgerEntry`; `finance.cashCents` recomputed via `accountBalanceCents`; invariants ensure credit equals gate; year marker persists | source-verified |
| Repeatable and economical | Not functional | No second payment path; but first payment cannot occur | source-verified |

## Trace

- **Ledger posting.** `recordVerificationOutcome` calls `postLedgerEntry(state.ledger, state.clock, 'Clean audit credit <key>', [cash debit 5000, other_income credit 5000])` only when `creditCents === 5000 && cleanAuditCreditCents(state) === 0 && !settled`. It then sets `finance.cashCents = accountBalanceCents(ledger, 'cash')` and `verification.creditSettlementYearIndex = state.clock.yearIndex`.
- **NAV.** `environmentalQualityBreakdown` (scoring.ts) reads `extendedSystems.verification.traceabilityCreditCents`, but zeroes the bucket when `creditSettlementYearIndex !== undefined` so the settled cash is not double-counted. The bucket is set during `recordVerificationOutcome` only while the audit is clean; as implemented it is never set because `cleanAuditCreditCents` is always 0.
- **Scoring.** `scoreFarmRun` → `stewardshipSignals` exposes `cleanAuditCreditCents: cleanAuditCreditCents(audited)` and `auditReadiness`. It is reported on the score, not used to alter the terminal cash/NAV beyond the ledger.
- **Invariants.** `assertVerificationState` requires `traceabilityCreditCents === cleanAuditCreditCents(state)` when an outcomes array is present. The value is always 0; this invariant passes trivially.
- **Across tick.** `runTick` does not mutate `extendedSystems.verification`; outcomes and `creditSettlementYearIndex` persist. `assertStateInvariants` runs after each tick.
- **Year boundary.** `creditSettlementYearIndex` is a single number and is checked with `!== undefined` regardless of year, so the clean-audit credit is once per run, not once per year. `outcomes` are not cleared at year rollover; `currentVerificationOutcomes` spans all years, while `openIssue` is scoped to the current year. See FVI-06/FVI-12.
- **No duplicate path.** Search shows only `recordVerificationOutcome` writes `Clean audit credit` or sets `creditSettlementYearIndex`; `settle_ecosystem_credits` is a separate program payment.
- **Do not infer viability from reference runs.** The committed reference/lens artifacts do not test the inspector; no fixed-seed inspector run was executed.
- **Findings.** FVI-01, FVI-06, FVI-08, FVI-12.
- **Runtime status.** Not re-probed.
