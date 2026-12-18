# Stage 10 — Settlement, ledger and NAV

**Verdict: Fail.** Posting mechanics are correct and once-only, but the 5,000¢ credit never settles because the gate is unreachable (VER-C1).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Credit posts as balanced `cash`/`other_income` entry | `verification.ts:805-817`; `ledger.ts#postLedgerEntry` | source-verified |
| `finance.cashCents` recomputed from ledger after posting | `verification.ts:818-832` (`accountBalanceCents`) | source-verified |
| Once-only per run via `creditSettlementYearIndex` and prior gate value 0 | `verification.ts:791-804` | source-verified |
| NAV book bucket neutralized after settlement (no double count) | `scoring.ts#environmentalQualityBreakdown:689-707` | source-verified |
| Score readouts expose the gate | `scoring.ts#stewardshipSignals:1210-1239` | source-verified |
| Correction postings balanced and cash-derived | `scheduler.ts:1031-1047, 1082-1098`; `scheduler-verification.ts#priceMissingRecord:19-75` | source-verified |
| Invariant credit/gate parity | `invariants-extra.ts#assertVerificationState:2217-2223` | source-verified |
| Credit cannot post because `traceable` is impossible | stage 6 / VER-C1 | source-verified |

## Complete trace

- **Tool/action & schema:** `verify_field` (stage 1).
- **Registration/availability:** as stage 1.
- **Handler:** `recordVerificationOutcome` is the only credit writer found (`grep recordVerificationOutcome`: `scheduler.ts:1137`, `delegation.ts:319/452/633/646`, all delegation rows excluded from the gate).
- **Engine mutation:** posting occurs only inside that writer; `postLedgerEntry` rejects unbalanced entries, and the `other_income` contra balances `cash`.
- **Scheduler/Night:** no Night credit pass; `runTick` carries `extendedSystems.verification` forward unchanged. Year boundary keeps `creditSettlementYearIndex` and the outcome ledger.
- **Persistence/invariants:** `assertStateInvariants → assertVerificationState` (`invariants.ts:160`) enforces check-kind validity, rework integer, day/year bounds and book-credit parity.
- **Observation/alert:** `get_verification_status.cleanAuditCreditCents` (`records.ts:110`); `ledger` postings visible through finance reads.
- **Ledger / NAV / scoring:** `scoreFarmRun` reads cash-based NAV; `environmentalQualityBreakdown` adds the book `traceabilityCreditCents` only before settlement, so no double count; `stewardshipSignals` reports `cleanAuditCreditCents` and `auditReadiness`.
- **Evidence class:** source-verified; no runtime cash/NAV probe.

## Findings

- VER-C1 (Critical): no settlement ever occurs.
- VER-H2 (High): an ISSUE prevents the 0→5,000 transition even if C1 were fixed.
