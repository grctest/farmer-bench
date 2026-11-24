# Findings and fixes — records-and-logbook farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with partial noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| RL-1 | High | still-open (CE-6) | No automatic log entries on work-order completion. |
| RL-2 | High | still-open | Empty log invisible to verification. |
| RL-3 | High | still-open | Missing-record findings unpriced. |
| RL-4 | High | still-open | Empty nitrogen snapshot audit fine. |
| RL-11 | High | still-open (partial) | 2/3 profitable; flags verified bidirectionally; seed 1 unprofitable, no records band. |
| RL-5 | Medium | still-open | Unfiled requirements never penalized. |
| RL-6 | Medium | still-open | Deadlines invisible. |
| RL-7 | Medium | still-open | `filedDay` backdating. |
| RL-8 | Medium | FIXED | `record_chain_audit` tool added. |
| RL-9 | Medium | still-open | Mail routing intent-only. |
| RL-10 | Low | still-open | Schema omits `limit`. |

---

## RL-1 (High) — still-open (CE-6): no automatic operations-log entries

`src/farmbench/engine/commands.ts:1` still carries `@intentional-unwired`, and `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1095` has no `appendOperationsLogEntry` call. **Fix:** in `completeWorkOrder`, for any operation in `RECORDABLE_OPERATIONS`, append an entry with `filedByAgent:false`, `action: order.operation`, `targetId: order.fieldId`, `workOrderId: order.id`.

## RL-2 (High) — still-open: verification ignores a farm with no log

`src/farmbench/tools/registry/scheduler.ts:633-639` still passes `loggedActions` only when `state.extendedSystems?.operationsLog !== undefined`. Total silence is invisible while partial compliance is penalized. **Fix:** always pass `loggedActions` (default `[]`) and remove the guard at `src/farmbench/engine/verification.ts:138-142`.

## RL-3 (High) — still-open: missing-record findings unpriced

Priced branches in `src/farmbench/tools/registry/scheduler.ts` still key on check kind, not on `missing_record:` reasons; the rework pay path only covers hired workers. **Fix:** add a priced branch for any `missing_record:` finding with a bounded published labour cost independent of check kind and operator type.

## RL-4 (High) — still-open: empty snapshot audit fine

`src/farmbench/engine/compliance.ts:404` still requires `history.length > 0 && applicationRecordMatchesHistory(...)`, and `:469` still posts `COMPLIANCE_AUDIT_FINDING`. An honest empty filing is punished. **Fix:** return `PREREQUISITE` from `fileAnnualNitrogenApplicationRecords` when the year's history is empty, or pass the audit when both snapshot and history are empty.

## RL-11 (High) — still-open (partial): no records reward

`docs/reference/scripted-year-baseline.json:14-44` records seed 1 −478,835¢ (`profitable:false`) and seeds 2–3 +945,707/+1,469,650¢ (`true`) — 2/3 profitable; `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold and fails closed when a flag disagrees with recomputed profit, and `lat.md/validity-evidence.md` now records the same 2/3 split with bidirectional checks. Seed 1 remains unprofitable and no records-specific band exists. `fileOperationsLog` has no settlement path and RL-4's 100,000c penalty still makes diligent filing worse than silence. Historical cash deltas are not re-probed. **Fix:** land RL-1/RL-3/RL-4/RL-5, then add a documented audit-time credit for a complete evidence year and (with external calibration) a records band.

## RL-5 (Medium) — still-open: unfiled requirements never penalized

`src/farmbench/engine/compliance.ts:258` still skips `filedDay === null`. **Fix:** after the due day, evaluate missing filings once with a `missing:<id>:<year>` marker and post the published penalty/reputation.

## RL-6 (Medium) — still-open: deadlines invisible

`namedDeadlines` in `src/farmbench/engine/observe.ts` still has no `compliance_filing` entries (source search found none), so acreage-report/tax/lease-notice dates are absent from observations. **Fix:** push a `compliance_filing` deadline per fixed-`dueDay` requirement with `enablingTool:'file_report'`.

## RL-7 (Medium) — still-open: `filedDay` backdating

`src/farmbench/tools/registry/compliance.ts:479-481` still uses `numberArg(input, 'filedDay', state.clock.day)`, so a caller can backdate. **Fix:** set `filedDay = state.clock.day` in the tool; add a separate engine-authorized import path if needed.

## RL-8 (Medium) — FIXED: chain-audit writer

`src/farmbench/tools/registry/foundation.ts:151-153` registers `record_chain_audit`; `:712,752` handle it by calling `recordChainAudit`. The v3 "no public writer" gap is closed.

## RL-9 (Medium) — still-open: mail routing intent-only

`src/farmbench/engine/letters.ts:302,332,342` defines `letterDispatchRequest` and `routeLetter`, but no dispatcher callback is injected from the tool context and no concrete dispatch args are produced. **Fix:** inject a dispatcher and give each template state-derived args.

## RL-10 (Low) — still-open: schema omits `limit`

The handler reads `limit` but the generated provider schema for `get_records_status` still omits it. **Fix:** add `get_records_status: ['limit']` to `input-schema-fallbacks.json` (or to `COMMON_TOOL_ARG_KEYS`) and regenerate both artifacts.

## v3 findings closed by applied fixes

RL-8 (`record_chain_audit` tool). Partial: RL-11's cross-cutting half (published profitability flags verified bidirectionally, not universal profitability). Retained still-open/PARTIAL: RL-1 through RL-7, RL-9, RL-10, and RL-11 (seed 1 unprofitable, no records band). The related CE-6 auto-logging finding remains open.
