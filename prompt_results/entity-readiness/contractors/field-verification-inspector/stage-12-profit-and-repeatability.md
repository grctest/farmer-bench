# Stage 12 — Profit and repeatability

**Stage verdict: Not verifiable economically; technically partially functional.** The credited amount is a real 5,000¢ NAV bucket, and the priced failure costs are bounded (1,500¢ ration, 5,000¢ recalibration, up to 5,000¢ missing record, plus inspector wages). The credit can be earned with very little effort (owner inspector skill defaults above the floor, chain-duty gate vacuous absent an audit, coverage 100 with no other recordable work), which makes the NAV lift cheaply obtainable. A second check cycle works. No fixed-seed 365-day probe was run, so no profitability or entity-level value claim is made.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Same tool (source-verified). |
| Reachable | Pass | Second cycle uses a new prior order / new effect data (source-verified). |
| Executed | Pass | Handler repeats deterministically (source-verified). |
| Effective | Partial | Credit is NAV-only; costs are cash-side on failure (source-verified). |
| Observable+recoverable | Partial | No mid-season credit/readiness view (source-verified). |
| Settled+durable | Fail | Credit does not settle to cash (source-verified). |
| Repeatable+economical | Not verifiable | No fixed-seed season run; source arithmetic only (no runtime-probed evidence). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| Credit is 5,000¢ (≈$50) added to NAV at par | source-verified | `src/farmbench/engine/verification.ts:540`, `622-624`; `src/farmbench/engine/scoring.ts:406-425`, `498`, `526` | Pass |
| Credit does not reach cash | source-verified | no `postLedgerEntry` for credit (`verification.ts:543-575`) | Fail |
| Failure costs are bounded and cash-side | source-verified | `scheduler.ts:822` (1500), `873` (5000); `operations-log.ts:27-31` cap 5000; ledger resync at `scheduler.ts:843-846,894-897` | Pass |
| Inspector wages paid per accepted check | source-verified | `scheduler.ts:718-741` (`0.5 + rework` × hourly wage) | Pass |
| Owner inspector always clears skill floor | source-verified | `scheduler.ts:589` (`W-owner` → worker undefined → skill 1.5); `verification.ts:86` (0.5) | Exploit surface |
| Chain-duty gate vacuous by omission | source-verified | `chain-audit.ts:70-78`; `verification.ts:616` | Exploit surface |
| Credit can be obtained from a single clean check | source-derived arithmetic | `verification.ts:612-624` + `operations-log.ts:250-262` (coverage 100 when no recordable work) | Pass (not runtime-probed) |
| Second cycle with new work-order data works | source-verified | `scheduler.ts:522-532` picks any prior order; `verification.ts:556-559` appends outcomes | Pass |
| Repeated checks re-pay/re-post across rounds | source-verified | `dispatcher.ts:774-793`; `scheduler.ts:753-900` | Partial |
| One ISSUE blocks the credit until aged out of 24-outcome window | source-verified | `verification.ts:538`, `556-559`, `612-617` | Partial |
| Fixed-seed 365-day season using inspector reaches terminal state | not verified | no dispatcher probe authorized | Not verifiable |

## Full operational trace

- **Public tool/action + exact schema.** As stage 1; no economics arguments in either tool schema (source-verified).
- **Registration / availability predicate.** As stage 1.
- **Handler.** `scheduler.ts:520-948`; the economic surface is the rework pay (`718-741`) and ISSUE costs (`753-900`), plus credit computation at `921`.
- **Engine mutation.** Ledger postings and cash resync on failures only; verification state field on every accepted check (`verification.ts:543-575`).
- **Scheduler/Night caller.** No Night payment for the credit; `runTick` persists state; `scoreFarmRun` reads the credit into NAV at terminal scoring (`scoring.ts:813`, `851`).
- **Persisted state + invariants.** Credit field unvalidated (stage 10); outcome history bounded at 24 (`verification.ts:538`).
- **Observation/alert.** Result `extraCostCents`/`spoilageDockedCents`; final `stewardshipSignals` (`scoring.ts:851`); no mid-season readout (FVI-05).
- **Ledger/NAV settlement.** Failure costs post and reduce cash; credit increases NAV without cash. Economic reconciliation is therefore asymmetric: $50 on the book side with no corresponding cash inflow (FVI-01).
- **Exact source symbols.** `verification.ts#CLEAN_AUDIT_CREDIT_CENTS` (540), `#recordVerificationOutcome` (543), `#verificationFieldsFor` (578), `#cleanAuditCreditCents` (622); `scheduler.ts#pay` (718), `#downstream` (753); `operations-log.ts#MISSING_RECORD_*` (27-31), `#operationsLogCoverage` (250); `chain-audit.ts#chainAuditReport` (37); `dispatcher.ts#idempotencyKey` (775); `scoring.ts#scoreFarmRun` (813).
- **Evidence class.** Source arithmetic is **source-verified**; `lat.md/agent-readiness.md:83` reference-profitability figures are **historical/committed-artifact** and are not used as proof for this entity; there is no **runtime-probed** evidence. No seed/ruleset/opening/horizon was executed.

## Findings raised

- **FVI-01 (High)** — the economic benefit is book-only; no cash settlement.
- **FVI-06 (Medium)** — vacuous chain-duty gate lowers the effort needed for the NAV lift.
- **FVI-07 (Medium)** — repeated calls duplicate cash costs without increasing the credited benefit.
- **FVI-08 (Medium)** — an ISSUE permanently discounts the season's credit after one failure.
