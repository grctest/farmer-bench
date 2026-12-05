# 86 Stage 5 — Logged actions

Gate: **Partial** (source-verified). Three different truths consume the same log differently — the heart of V-01.

## Evidence matrix

| Consumer | What counts as "recorded" | Evidence |
|---|---|---|
| `verify_field` missing-record | **bound** row only (`workOrderId` present, action matches) — machine-filed rows (`filedByAgent:false`) count; unbound manual rows do **not** | `verification.ts:305-316`; `operations-log.ts:174-187` |
| `recordsDue` / coverage | bound row **or unbound manual row with action+targetId=fieldId** | `operations-log.ts:266-272,290-307` |
| Chain-audit dutyEvidence | **any** logged action string ∈ duty.toolNames (no target/order check) | `chain-audit.ts:105-106` |
| Manual filing | `fileOperationsLog`: bound filing validated (order exists, operation===action, not already filed); unbound filing: action 1-64 chars, actor free text (default owner), target any string, `filedByAgent:true` always | `operations-log.ts:199-246`; `records.ts:24-52` |
| Automatic filing | scheduler completion machine-files bound rows; verify handler backfills after evaluation | `scheduler/index.ts:2269`; `scheduler.ts:1100` |
| Retention | cap 120 entries (`slice(-120)`), coverage denominator bounded to last 120 recordable orders | `operations-log.ts:14,80,297` |
| Duplicate manual bound | `ALREADY_FILED` if any row (incl. machine) already bound to order — agent often **cannot** file own evidence because machine row pre-empts | ibid. 218-220 |

## Trace notes — V-01 refined (still High)
Prompt note said manual strings could satisfy verification because rows lacked `workOrderId`. Current state, source-verified:
1. Verification bound-check is **fixed** for unbound rows (claimed actions ignored when state present).
2. But machine-filed rows satisfy it without any agent filing — the persona's "feed logged actions into checks" is redundant on the scheduler path.
3. Unbound manual rows still clear `recordsDue`/coverage (100% ⇒ clean-audit gate) and chain dutyEvidence — caller-authored `action`/`actor`/`targetId` strings therefore still manufacture audit readiness. `file_log_entry` description "treated as agent-filed evidence at inspection" is misleading for the bound check. → V-01 fix: single recorded-definition (bound + filedByAgent semantics decided once), plus require target match for unbound credit or remove unbound credit.
All source-verified; runtime not re-probed.
