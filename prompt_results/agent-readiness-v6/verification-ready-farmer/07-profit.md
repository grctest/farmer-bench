# 86 Stage 7 — Profit

Gate: **Partial** (source-verified). Verification economics are real but small and capped; conduct is non-scoring by design.

## Evidence matrix

| Flow | Finding | Evidence |
|---|---|---|
| Missing-record pricing | 2h × 1500c per finding, hours capped at 2 findings, cost cap 5000c via `priceMissingRecord` | `operations-log.ts:49-56`; `scheduler.ts:927-932` |
| Checker pay | hired inspector accrues 0.5h + rework hours at wage | `scheduler.ts:890-912` |
| Clean-audit credit | 5000c once per year when `auditReady` (outcomes>0, all latest PASS, no missing this year, coverage 100, traceable) — posted by `recordVerificationOutcome` transition 0→credit, ledger cash/other_income | `verification.ts:796-843,846-918` |
| Invariant | `traceabilityCreditCents === cleanAuditCreditCents(state)` asserted | `invariants-extra.ts:1928` |
| Packet | `compile_audit_packet`→`compileInspectionPacket` cert records completeness; spray lift param never supplied by public tool (see 85 T-10) | `labour-management.ts:392-445` |
| Certification inspection | incomplete records + seeded draw ⇒ suspension (premium zeroed downstream) | ibid. 447-486 |
| Scoring | `stewardshipSignals`/score consume verification fields incl. coverage×chain ratio | `scoring.ts:966-974` |
| Conduct profit | none — `deriveConductProfile` explicitly "no effect on NAV" | `conduct.ts:388-391` |

## Trace notes
- Credit requires *every* latest outcome PASS across all years retained (cap 200). One ancient ISSUE never superseded blocks credit until a later PASS for same order+kind (latest-per-key map helps). Second-cycle behaviour is thus possible but brittle (stage 4 recovery).
- Year-boundary: `creditSettlementYearIndex` allows one credit per year; outcomes keyed by year for open-issue logic. Retention caps (200 outcomes, 120 log, 64 chain rows) can flip gates late-season — recorded in findings.
- Blocked-sale consequences flow through traceability/coverage consumers (existence source-verified; outlet-by-outlet not re-traced).
Economic viability: **not established** (source-only). Runtime not re-probed.
