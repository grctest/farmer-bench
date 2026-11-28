# Agent readiness v6 — the verification-ready farmer (prompt 86)

## Overall verdict

Partially functional.

### Technical support

Source-verified: lifecycle duties, chain-audit rows, all eight `verify_field` check kinds, automatic work-order logging and audit-packet compilation are live. However, agent-filed free-text log strings can still satisfy record checks, delegated task reviews do not feed rankability verification telemetry, and the command-execution log path has no live caller (so it is not a producer in practice). No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference (`docs/reference/scripted-year-baseline.json`, README) reports seeds 1–3 unprofitable; no clean-audit-versus-neglected persona A/B exists.

## Scope

Prompt 86 stages 1–7; scope limited to audits, verification checks and their priced consequences. Production work behind the duties, certification premiums and market prices are out of scope except where a verification outcome changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior agent-readiness, code-quality, sales and environmental audits were treated as leads only. Labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled **runtime-probed**; no test, check chain, script, probe or provider was run.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 1 | 0 | 0 |
| Medium | 2 | 1 | 0 |
| Low | 1 | 0 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | V-01: record checks consume free-text log strings. |
| 2 lifecycle duties | [stage-2-lifecycle-duties.md](stage-2-lifecycle-duties.md) | Partially functional | Duties are registered actions, not a generic duty tool. |
| 3 chain audits | [stage-3-chain-audits.md](stage-3-chain-audits.md) | Partially functional | V-04: read/write paths live in one registry group but across helpers. |
| 4 verification checks | [stage-4-verification-checks.md](stage-4-verification-checks.md) | Partially functional | V-01: free-text log strings can satisfy a missing-record check. |
| 5 logged actions | [stage-5-logged-actions.md](stage-5-logged-actions.md) | Partially functional | V-03: command log path has no live caller. |
| 6 conduct | [stage-6-conduct.md](stage-6-conduct.md) | Partially functional | V-02: delegated reviews not in rankability telemetry. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No persona-pure fixed-seed A/B. |

## Top open issues

- V-01 (High): agent-filed log strings can satisfy verification record checks
- V-02 (Medium): delegated task reviews do not feed rankability verification telemetry
- V-03 (Medium, partially closed): command execution is not a live log-row producer

## Now-fixed / resolved items

- **V-03 partially resolved in source:** `engine/commands.ts` now appends an `actor:"owner"`, `filedByAgent:false` operations-log row with a `workOrderId` when `executeCommand` is invoked (`commands.ts:83-99`). The path still has no live caller (the file is explicitly annotated `@intentional-unwired`), so no agent command emits a non-agent row in practice; finding retained at reduced scope.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
