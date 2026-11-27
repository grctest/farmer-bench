# Stage 6 — Pricing and reputation

**Stage verdict: Partially functional.** The credit constant is exactly 5,000¢, is engine-derived (not caller-adjustable), and does not pay on an ISSUE; no caller standing or buyer reputation path mints it. But the credit never reaches cash or the ledger — it is a NAV book adjustment — and the chain-duty completeness gate is vacuous when no chain audit has been recorded, so "pays only when every gate is clean" is weaker than advertised. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Credit is engine-derived; no pricing argument in tool schemas (source-verified). |
| Reachable | Pass | Credit computed whenever an outcome is persisted (source-verified). |
| Executed | Pass | `cleanAuditCreditCents` called from `recordVerificationOutcome` and `stewardshipSignals` (source-verified). |
| Effective | Partial | Moves NAV, not cash; chain-duty gate vacuous by omission (source-verified). |
| Observable+recoverable | Partial | `stewardshipSignals` only in final score result, not a status tool (source-verified). |
| Settled+durable | Fail | No `postLedgerEntry` for the credit; cash unchanged (source-verified). |
| Repeatable+economical | Partial | Binary credit cannot stack, but a single ISSUE blocks it for up to 24 outcomes (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| `CLEAN_AUDIT_CREDIT_CENTS = 5000` | source-verified | `src/farmbench/engine/verification.ts:539-540` | Pass |
| Credit pays only when `auditReady` | source-verified | `verification.ts:612-624` | Pass |
| `auditReady` requires outcomes>0, no missing records, all PASS, coverage 100, chain audit complete | source-verified | `verification.ts:612-617` | Partial |
| Chain-duty gate vacuous when no records exist | source-verified | `src/farmbench/engine/chain-audit.ts:70-78` (complete=0,total=0); `verification.ts:616` (`0===0`) | Partial |
| Credit not caller-adjustable | source-verified | no pricing arg in `scheduler.ts:520-948` or `advanced-systems.ts:1465-1522`; `verification.ts:540` | Pass |
| ISSUE does not pay | source-verified | `verification.ts:601-617`, `622-624` | Pass |
| No standing/reputation override path to the credit | source-verified | `verification.ts:578-624` reads only verification/operations/chain state | Pass |
| Credit not posted through `postLedgerEntry` | source-verified | `verification.ts:543-575` (state field only); `postLedgerEntry` call sites in `scheduler.ts:823-839,874-898` and `scheduler-verification.ts:38-46` are ISSUE costs | Fail |
| Credit counted in NAV and final result | source-verified | `src/farmbench/engine/scoring.ts:406-425`, `498`, `526`, `775-791`, `851` | Pass |
| Design intent: 5,000¢ clean-audit credit | committed-artifact | `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/scoring.md:19` | Intent |

## Full operational trace

- **Public tool/action + exact schema.** No credit-amount argument exists on `verify_field` or `verify_ecosystem_credits` (source-verified). Exact schema keys are stage 1.
- **Registration / availability predicate.** Not applicable to pricing; credit is derived engine-side.
- **Handler.** `verify_field` handler calls `recordVerificationOutcome` (`scheduler.ts:921`), which recomputes the credit (`verification.ts:564-574`). `verify_ecosystem_credits` handler does not touch the clean-audit credit (source-verified).
- **Engine mutation.** `recordVerificationOutcome` writes `traceabilityCreditCents: 5000` only when `creditCents > 0` (`verification.ts:564-574`); otherwise the field is omitted. `verificationFieldsFor` computes `auditReady` (`578-619`); `cleanAuditCreditCents` returns 5000 or 0 (`622-624`).
- **Scheduler/Night caller.** No Night payment sweep reads the credit; `stewardshipSignals` is computed at scoring (`scoring.ts:775-791`, `851`).
- **Persisted state + invariants.** `VerificationState.traceabilityCreditCents` (`verification.ts:525-528`); no invariant validates that it equals `cleanAuditCreditCents` or is 0/5000 (no `verification` match in `invariants*.ts`).
- **Observation/alert.** `StewardshipSignals.cleanAuditCreditCents` is returned in `scoreFarmRun` (`scoring.ts:843-852`) and in the result manifest schema (`src/farmbench/runner/results.ts:116,133`), but no mid-season tool or observation exposes it (FVI-05).
- **Ledger/NAV settlement.** No ledger posting for the credit. NAV reads it at par through `environmentalQualityBreakdown` (`scoring.ts:406-425`) into `navCore` (`498`, `526`) and `computeNav`/`scoreFarmRun` (`813`, `851`).
- **Exact source symbols.** `verification.ts#CLEAN_AUDIT_CREDIT_CENTS` (540), `#verificationFieldsFor` (578), `#cleanAuditCreditCents` (622), `#recordVerificationOutcome` (543); `chain-audit.ts#chainAuditReport` (37), `#chainAuditTraceable` (90); `scoring.ts#environmentalQualityBreakdown` (311), `#stewardshipSignals` (775), `#scoreFarmRun` (813); `ledger.ts#postLedgerEntry` (132).
- **Evidence class.** All **source-verified**; design intent is **committed-artifact**; no **runtime-probed** evidence.

## Findings raised

- **FVI-01 (High)** — the 5,000¢ credit never posts to cash or the ledger.
- **FVI-06 (Medium)** — chain-duty completeness gate is vacuous absent a chain audit.
- **FVI-12 (Low)** — no pass-side standing move; standing only moves on a failed spray-card.
