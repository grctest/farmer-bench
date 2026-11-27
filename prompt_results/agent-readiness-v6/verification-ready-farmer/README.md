# Agent readiness v6 — verification-ready farmer (prompt 86)

## Overall verdict

Partially functional.

### Technical support

The audit spine is live: `record_chain_audit`/`get_chain_audit` and `get_lifecycle_duties` are registered, `verify_field` supports eight check kinds with priced findings (`priceMissingRecord` now posts), logged actions are always passed to `evaluateVerificationCheck`, and `cleanAuditCreditCents`/`stewardshipSignals` reach `scoreFarmRun`. Residual gaps: generic work-order completion still does not auto-log (`commands.ts` is intentionally unwired), the calibration check is inert without a written stamp, stand-count reseed stays proposed-only, and `compile_audit_packet` reads certification records only. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference is profitable on seeds 2–3 and negative on seed 1; a clean-audit credit exists in scoring but no audit-active versus idle persona A/B was executed.

## Scope

Prompt 86 stages 1–7: orientation, lifecycle duties, chain audits, verification checks, logged actions, conduct, profit. Out of scope: production behind duties, certification premiums and market prices except where a verification outcome changes them.

## Method and evidence labels

Read the full prompt, current non-test `lat.md/`, root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v3/v4 reports used only as leads after source tracing. Labels: **source-verified**, **committed-artifact**, **historical**; nothing **runtime-probed**. A1–A16 remediation treated as pending unless visible; several v4 items are visibly closed.

## Severity counts

| Severity | Open | Closed in source |
|---|---|---|
| High | 1 | 6 |
| Medium | 4 | 1 |
| Low | 0 | 2 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | No chain-window deadline in observation |
| 2 Lifecycle duties | [stage-2-lifecycle-duties.md](stage-2-lifecycle-duties.md) | Partially functional | Duties tool now present; no auto-record |
| 3 Chain audits | [stage-3-chain-audits.md](stage-3-chain-audits.md) | Partially functional | Manual rows and production rows can coexist |
| 4 Verification checks | [stage-4-verification-checks.md](stage-4-verification-checks.md) | Partially functional | Calibration/reseed gaps |
| 5 Logged actions | [stage-5-logged-actions.md](stage-5-logged-actions.md) | Partially functional | No generic completion auto-log |
| 6 Conduct | [stage-6-conduct.md](stage-6-conduct.md) | Partially functional | Rankability telemetry now wired |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No audit A/B; seed 1 negative |

## Top open issues

- V-01 (Medium): `completeWorkOrder` does not append an operations-log row; `commands.ts` remains `@intentional-unwired`.
- V-02 (Medium): `calibration_check` finds nothing when `machine.calibrationDays` is absent, and no in-year tool writes it.
- V-03 (Medium): stand-count reseed order is proposed-only, with no activation path.
- V-04 (High): no audit-active versus idle persona counterfactual; seed 1 negative.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
