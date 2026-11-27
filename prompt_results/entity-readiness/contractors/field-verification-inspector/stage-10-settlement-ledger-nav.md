# Stage 10 — Settlement, ledger and NAV

**Stage verdict: Not functional for credit settlement (the service is otherwise partially functional).** The 5,000¢ clean-audit credit is computed once, stored as `traceabilityCreditCents` and folded into book NAV by `scoreFarmRun`; it is binary so it cannot double-pay. But it never posts through `postLedgerEntry`, cash does not move at the same tick, and the only ledger postings in this service are the ISSUE-response costs. This contradicts the stated settlement requirement. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Credit engine-derived (source-verified). |
| Reachable | Pass | Computed on every outcome persistence (source-verified). |
| Executed | Pass | `recordVerificationOutcome` calls `cleanAuditCreditCents` (source-verified). |
| Effective | Partial | Moves NAV at par; does not move cash (source-verified). |
| Observable+recoverable | Partial | Reported only in final `stewardshipSignals` (source-verified). |
| Settled+durable | Fail | No ledger posting, no cash/NAV same-tick settlement (source-verified). |
| Repeatable+economical | Pass | Binary field cannot stack (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| Credit computed from persisted outcomes on each check | source-verified | `src/farmbench/engine/verification.ts:564-574` | Pass |
| Credit stored as `verification.traceabilityCreditCents` | source-verified | `verification.ts:525-528`, `571` | Pass |
| Credit NOT posted through `postLedgerEntry` | source-verified | `verification.ts:543-575` has no ledger import; `postLedgerEntry` call sites are `src/farmbench/tools/registry/scheduler.ts:823-839,874-898` and `scheduler-verification.ts:38-46` | Fail |
| Cash does not reflect the credit | source-verified | cash resync only after ISSUE postings (`scheduler.ts:843-846,894-897`); no credit posting anywhere | Fail |
| NAV includes the credit at par | source-verified | `src/farmbench/engine/scoring.ts:406-425`, `498`, `526` | Pass |
| `scoreFarmRun` reports the credit via `stewardshipSignals` | source-verified | `scoring.ts:775-791`, `813`, `843-852` | Pass |
| No second path re-pays the same clean audit | source-verified | `verification.ts:622-624` binary; `settle_ecosystem_credits` is a different record and requires `status==='verified'` (`advanced-systems.ts:1543-1548`) | Pass |
| State survives `runTick` / year boundary | source-verified | verification lives in `extendedSystems` persisted by `runTick` (`src/farmbench/engine/tick.ts:80`); record year/day stamped (`verification.ts:548-555`) | Pass (source-only) |
| Design intent: cash and NAV settle the credit at the same tick | committed-artifact | `lat.md/finance.md:7-11`, `lat.md/finance-night.md`, `lat.md/scoring.md:17-19` | Intent, not implemented |

## Full operational trace

- **Public tool/action + exact schema.** `verify_field` returns `extraCostCents`, `spoilageDockedCents` in its result (`scheduler.ts:941-942`); no credit amount in the result envelope (source-verified).
- **Registration / availability predicate.** Not applicable.
- **Handler.** `scheduler.ts:920-921` calls `withAutoRecordedWorkOrders` then `recordVerificationOutcome`; the latter is the only writer of the credit field.
- **Engine mutation.** `verification.ts:560-574` rebuilds `extendedSystems.verification` with `outcomes` and, when `creditCents > 0`, `traceabilityCreditCents: creditCents`. There is no `postLedgerEntry` call in this file and no `finance.cashCents` update for the credit.
- **Scheduler/Night caller.** No Night sweep posts the credit. `runTick` (`tick.ts:80`) advances state and runs invariants; verification is carried in state unchanged.
- **Persisted state + invariants.** `VerificationState` augmentation (`verification.ts:531-535`); `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:89`) does not validate the credit field (no `verification` match in `invariants*.ts`).
- **Observation/alert.** No mid-season observation. `stewardshipSignals.cleanAuditCreditCents` appears in `scoreFarmRun` output (`scoring.ts:851`) and the result manifest (`src/farmbench/runner/results.ts:116,133`).
- **Ledger/NAV settlement.** `postLedgerEntry` (`src/farmbench/engine/ledger.ts:132`) is used only for ISSUE costs. `environmentalQualityBreakdown` reads the credit (`scoring.ts:406-425`) into `navCore` (`498`, `526`), so NAV rises 5,000¢ while cash does not. `scoreFarmRun` (`813`) returns both bases and the stewardship signal.
- **Exact source symbols.** `verification.ts#recordVerificationOutcome` (543), `#cleanAuditCreditCents` (622), `#CLEAN_AUDIT_CREDIT_CENTS` (540); `ledger.ts#postLedgerEntry` (132), `#accountBalanceCents` (194); `scoring.ts#environmentalQualityBreakdown` (311), `#scoreFarmRun` (813), `#stewardshipSignals` (775); `tick.ts#runTick` (80); `advanced-systems.ts#settleEcosystemTool` (1526).
- **Evidence class.** All **source-verified**. `lat.md/finance.md`/`lat.md/scoring.md` are **committed-artifact** intent. No **runtime-probed** evidence; the same-tick cash/NAV claim is a source-derived absence, not a runtime observation.

## Findings raised

- **FVI-01 (High)** — credit has no ledger posting and does not reach cash.
- **FVI-06 (Medium)** — the chain-duty precondition is vacuous when no chain audit record exists.
- **FVI-10 (Medium)** — no invariant ties `traceabilityCreditCents` to `cleanAuditCreditCents(state)`.
