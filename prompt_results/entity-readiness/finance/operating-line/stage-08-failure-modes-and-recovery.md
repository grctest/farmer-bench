# Stage 8 — Failure modes and recovery

**Entity:** `operating line` · **Verdict: Functional (OL-03/OL-04 resolved)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Failure | Guard / code | Class | Non-destructive? | Result |
|---|---|---|---|---|
| Insufficient cash | `INSUFFICIENT_FUNDS` + `enablingTool: borrow_operating_line` | source-verified | yes (early return before fee) | PASS |
| Ineligible collateral | `creditDecision` denial / `CREDIT_DENIED` | source-verified | yes | PASS |
| Caller-forged flags | `ignoredArgs` (`:1008-1022`) | source-verified | yes | PASS (OL-01 resolved) |
| Duplicate settlement | monotonic sequence + fee marker (`finance-credit.ts:348-362`) | source-verified | yes | PASS |
| Fractional draw | `VALIDATION_ERROR` / `ToolInputError` | source-verified | yes | PASS (OL-03 resolved) |
| Post-horizon disbursement | `LEAD_TIME_EXCEEDS_HORIZON` (`:308-325`) | source-verified | yes (before fee) | PASS (OL-04 resolved) |
| Blocked sale (lien/covenant) | `lender.ts` lien gate | source-verified | yes | PASS |

**Gates:** Reachable/Executed/Observable/Settled/Recoverable PASS. `assertStateInvariants` holds on each early-return path (no partial ledger post).

**Findings:** None open. OL-03 and OL-04 (was Medium each) are **resolved**; no cash mint on any failure path.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. OL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard. Post-remediation context: OL-02 — `credit.ts#lenderStandingTermFactor` is applied at `finance/lending-night.ts#interestAccrualNight` and `finance.ts#issueTermLoan`. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/finance.ts#issueTermLoan`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
