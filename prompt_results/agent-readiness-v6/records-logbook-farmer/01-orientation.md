# 01 Orientation

Question: can the records persona read coverage, retained log entries, due
recordable work, filing deadlines and the enabling tools *before* an audit
samples them?

## Public surface

| Tool | Order / phase / domain / readOnly | Schema | Handler | Reads |
|---|---|---|---|---|
| `get_records_status` | 99.2 / `*` / `documents` / readOnly | generated `fallbackInputSchema` (keys `action`, `limit`) | `src/farmbench/tools/registry/records.ts#recordsToolEntries` | `operationsLogCoverage`, `state.extendedSystems.operationsLog`, `recordsDue` |
| `get_observation` | 0 / `*` / observe | `observeToolEntries` | `src/farmbench/engine/observe.ts#buildObservation` | whole farm view |
| `get_upcoming_obligations` | ~26.5 / `*` / finance / readOnly | hand-written (`horizonDays`, `horizon_days`, `dry_run`) | `src/farmbench/tools/registry/finance.ts` | `upcomingObligationItems`, `upcomingNamedDeadlines`, `deadlineObservation` |
| `get_nmp_status` | 40 / `*` / compliance | generated | `src/farmbench/tools/registry/compliance.ts` | `complianceRequirements(state)` |
| `get_verification_status` | 99.3 / `*` / documents / readOnly | generated | `recordsToolEntries` | `verificationFieldsFor`, `cleanAuditCreditCents` |

## End-to-end trace

1. **Exposed.** `recordsToolEntries` contributes `file_log_entry` (99.1),
   `get_records_status` (99.2) and `get_verification_status` (99.3) to the
   compiled `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`). All three are
   admitted by `providerVisibleTools()` (`isAgentAdmitted` → not placeholder,
   not `agentSafe: false`). No duplicate names: `TOOL_BY_NAME` throws at
   construction on duplicates.
2. **Reachable.** `availableToolsForState` admits every entry whose `phase`
   matches and whose `prerequisite` is satisfied. None of the three declares a
   prerequisite or `available` predicate, so they are reachable on day 1 in
   every declared phase of `get_records_status`/`get_verification_status` and
   in `M/A/E` for `file_log_entry`.
3. **Executed.** `validateToolArgs` compiles the generated closed schema
   (`additionalProperties: false`) and rejects unknown keys; `normalizeToolArgKeys`
   mirrors snake-case aliases (`work_order_id → workOrderId`, `target_id →
   targetId`) before validation. `limit` is accepted on `get_records_status`
   and clamped by the handler to `0..50` with default 12.
4. **Effective.** `operationsLogCoverage(state)` returns 100 when there are no
   completed recordable orders; otherwise `round((recordable - due) / recordable * 100)`
   over the last 120 completed recordable orders. `recordsDue` returns
   `allDueRecords(state).slice(0, MAX_DUE_RECORD_ALERTS)` (12). Both are
   derived from persisted `state.workOrders` and `state.extendedSystems.operationsLog`.
5. **Observable.** `buildObservation` pulls `operationsLogAlerts(state)` into
   the alert fan-in (`src/farmbench/engine/observe-views.ts`, `alertFanIn`) so
   record gaps appear in `observation.alerts`. Observation deadline walls also
   publish compliance filing rows: `observe-alerts.ts` loops
   `COMPLIANCE_FILING_REQUIREMENTS`, skips filed ones, and pushes
   `filing:<id>` with kind `compliance_filing` and `enablingTool: 'file_report'`
   (only for requirements with a static `dueDay`).
6. **Settled and durable.** `assertOperationsLogState` (registered in
   `assertStateInvariants`) enforces bounded array length (≤ 120), unique ids,
   `day` in 1..365, non-negative `yearIndex`, non-empty action ≤ 64 chars, note
   ≤ 200 chars and boolean `filedByAgent`. Coverage and due reads use the same
   persisted state across ticks.

## Reality vs intent (defects)

- **F-38-2 (Medium)** — `operationsLogAlerts` returns `{id, kind, message, severity}`
  only; it carries no `enablingTool` (and no structured `workOrderId`), and
  `observe-views.ts` spreads it straight into the alert list. A text-only agent
  sees "No log entry for completed plant on f1" without the tool that clears it.
  (The named deadline wall does name `file_report`, but not the record gap.)
- **F-38-3 (Medium)** — `get_upcoming_obligations` (the orientation tool named
  in the prompt) does not publish compliance filing deadlines.
  `upcomingNamedDeadlines` (`src/farmbench/tools/registry/finance.ts`) adds
  FSA election, FSA acreage report, FSA payment, line due, covenant check,
  term loans, options, futures, contract deliveries, contract appeals and
  certification expiries — but never iterates `COMPLIANCE_FILING_REQUIREMENTS`.
  Filing deadlines are only visible through `get_observation`'s named deadline
  wall and through `get_nmp_status.requirements`.
- **F-38-6 (Low)** — `get_records_status` reports `entries: ...slice(-20)`
  regardless of `limit`, and `due` is already capped at 12 by `recordsDue`
  before the handler applies `limit` (up to 50). `limit: 50` cannot return 50
  due rows; `limit` is largely cosmetic.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed: one registry entry per tool | `TOOL_REGISTRY` build; `recordsToolEntries` | source-verified |
| Exposed: provider-visible | `providerVisibleTools`/`isAgentAdmitted` | source-verified |
| Reachable: open before prerequisites | `availableToolsForState` (no prerequisite on 3 records tools) | source-verified |
| Executed: schema/alias validation | `validateToolArgs`, `normalizeToolArgKeys`, generated schema | source-verified |
| Effective: coverage/due arithmetic | `operationsLogCoverage`, `recordsDue` | source-verified |
| Observable: alert + deadline surfaces | `observe-views.ts` fan-in; `observe-alerts.ts` compliance filing rows | source-verified |
| Observable: enabling tool on record alert | **absent** (F-38-2) | source-verified |
| Observable: filing deadlines in `get_upcoming_obligations` | **absent** (F-38-3) | source-verified |
| Durable: invariant | `assertOperationsLogState` | source-verified |
| Runtime behaviour | not re-probed | — |

## Stage verdict

**Partially functional.** The readout exists and is durable, but two
orientation surfaces are incomplete (F-38-2, F-38-3) and `limit` is misleading
(F-38-6).

---

**Post-remediation (2026-12-31):** F-38-2, F-38-3 and F-38-6 are implemented and verified; record-gap alerts now name `file_log_entry` with the work order, `get_upcoming_obligations` publishes compliance filing deadlines, and `limit` controls the returned slices (schema 1..120). See `findings-and-fixes.md#Implementation status`.
