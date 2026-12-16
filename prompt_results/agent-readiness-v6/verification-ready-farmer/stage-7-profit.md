# Stage 7 — Profit

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Missing-record rework reaches cash | pass | `priceMissingRecord` posts `labor` debit/cash credit, adds owner hours | source-verified |
| Verification extras | pass | check orders consume machine hours, fuel and wages | source-verified |
| Compliance fines | pass | violations feed the Night compliance pass | source-verified |
| Certification inspection | pass | `certificationRecordsComplete`, `suspendCertification` gates | source-verified |
| Blocked sales | pass | residue/traceability gates consume chain audit and records | source-verified |
| Clean-audit credit | pass | `cleanAuditCreditCents` = 5,000c when `auditReady`, settled once into cash | source-verified |
| `compile_audit_packet` | pass | `compileInspectionPacket` (`labour-management.ts`) | source-verified |
| Second cycle / year boundary | pass | outcomes are year-scoped, `creditSettlementYearIndex` prevents double posting | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | credit (5,000c) vs rework cost (1,500c/h × 2h, cap 5,000c/findings) and check costs not simulated | not verifiable |

## Trace

- Cash: `priceMissingRecord`, `postLedgerEntry`.
- NAV: `scoreFarmRun`, `stewardshipSignals` (`scoring.ts:1208`), `cleanAuditCreditCents`.
- Invariants: `assertStateInvariants`, `assertOperationsLogState`, `assertDelegationState`, `assertAdvancedSystemsState`.
- Persisted: `verification.outcomes`, `traceabilityCreditCents`, `creditSettlementYearIndex`.

## Notes

A clean audit is worth at most 5,000c plus avoided rework; the conduct fields that do not score are not counted as profit. No seed establishes persona profitability.
