# Stage 7: profit (verification-ready, v6 re-run)

**Verdict:** Not verifiable. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Executed | `compileInspectionPacket` | `engine/labour-management.ts` | inspection packet | source-verified |
| Effective | `certificationRecordsComplete`, `suspendCertification` | `engine/certifications.ts` | cash/fine effects | source-verified |
| Effective | `cleanAuditCreditCents`, `verificationFieldsFor` | `engine/verification.ts` | priced findings | source-verified |
| Effective | `stewardshipSignals`, `scoreFarmRun` | `engine/scoring.ts` | NAV signals | source-verified |
| Durable | `assertStateInvariants`, `assertOperationsLogState`, `assertDelegationState`, `assertAdvancedSystemsState` | `engine/state/invariants*.ts` | tick/phase/year survival | source-verified |
| Counterfactual | `v6-audit-readiness-farmer` | `runner/lifecycle-drivers-environmental.ts:1649-1657` (`proxyLens`) | harness proxy | committed-artifact |

## Trace

Missing-record rework, verification extras, compliance fines and certification inspection effects post through the ledger and dual-basis NAV; invariants guard record-cap eviction, task review and snapshots across ticks, phases and year boundaries. However, the audit-readiness edge is priced only by a `proxyLens` over `verification.traceabilityCreditCents` (`lifecycle-drivers-environmental.ts:1649-1657`), and rankability exclusion is driven by behind-the-machine checks, not delegated review (V-02). A non-scoring conduct field must not be counted as profit. With no persona-pure fixed-seed run, economic viability is **not verifiable**; the reference driver's unprofitability (`README.md:3`) is a whole-farm fact, not a persona A/B.

Finding links: [V-02](../findings-and-fixes.md#v-02--delegated-task-reviews-do-not-feed-rankability-verification-telemetry).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) V-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.
