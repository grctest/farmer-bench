# Agent readiness v6 — the verification-ready farmer (prompt 86)

## Overall verdict

Partially functional.

### Technical support

Chain audits, eight verify_field check kinds, logged actions and missing-record pricing are live and reach cash/NAV through `cleanAuditCreditCents`, `priceMissingRecord` and `scoreFarmRun`. But `file_log_entry` accepts caller-authored action strings that `evaluateVerificationCheck` matches by plain membership, and task-review conduct telemetry does not feed the rankability verification seam. No runtime probe was run.

### Economic viability

Not established for this persona. No clean-audit A/B season is published; the committed reference is unprofitable on seeds 1–3, and the clean-audit credit is capped at 5,000 cents.

## Scope

Prompt 86 stages 1–7; audits, checks, logged actions and priced findings. Production work behind the duties and certification premiums are out of scope except where a check outcome prices them.

## Method and evidence labels

Source-first audit of the current tree. Prior `agent-readiness*/`, `code-quality*/` and sales/environmental audits were treated as leads only. Labels: **source-verified** (traced in current source), **committed-artifact** (dated repository artifact), **historical** (prior report). Nothing is labelled **runtime-probed**; no test, check chain, script, probe or provider was run.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 1 | 0 | 0 |
| Medium | 2 | 0 | 0 |
| Low | 0 | 0 | 1 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | See stage doc |
| 2 lifecycle duties | [stage-2-lifecycle-duties.md](stage-2-lifecycle-duties.md) | Partially functional | V-03: command execution is not an auto-log producer. |
| 3 chain audits | [stage-3-chain-audits.md](stage-3-chain-audits.md) | Partially functional | V-04: read and write entries sit in the same registry group but different files. |
| 4 verification checks | [stage-4-verification-checks.md](stage-4-verification-checks.md) | Partially functional | See stage doc |
| 5 logged actions | [stage-5-logged-actions.md](stage-5-logged-actions.md) | Partially functional | V-01: forged action strings satisfy record checks; V-03: command auto-log is absent. |
| 6 conduct | [stage-6-conduct.md](stage-6-conduct.md) | Partially functional | V-02: conduct telemetry and rankability telemetry are separate producers. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No finding ID: persona profitability unproven. |

## Top open issues

- V-01 (High): Agent-filed log strings can satisfy verification record checks
- V-02 (Medium): Delegated task reviews do not feed rankability verification telemetry
- V-03 (Medium): Automatic work-order logging is live but command execution is not a producer
- V-04 (Low): `get_chain_audit` and `record_chain_audit` are split across registry groups

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

