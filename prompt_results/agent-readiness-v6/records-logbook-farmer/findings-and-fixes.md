# Findings and fixes — records-and-logbook farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### M-38-1 — Medium — `allDueRecords` treats an order as recorded when any log entry has the same `action` and `targetId` (`operations-log

**Finding (source-verified).** `allDueRecords` treats an order as recorded when any log entry has the same `action` and `targetId` (`operations-log.ts:229-232`); `entry.workOrderId` is never compared, so one generic entry can clear several completed orders. Applies to stage(s) 3.

**Fix.** Require `entry.workOrderId === order.id`, falling back to action/target only for explicitly referenced manual entries.

**Positive regression scenario (proposed).** One entry per completed order; coverage equals true per-order evidence.

**Negative regression scenario (proposed).** Filing one entry cannot satisfy two different completed orders.

### M-38-2 — Medium — `appendOperationsLogEntry` slices to `MAX_OPERATIONS_LOG_ENTRIES=120` (`:14,79`), but `operationsLogCoverage` (`:250-262`) and `allDueRecords` …

**Finding (source-verified).** `appendOperationsLogEntry` slices to `MAX_OPERATIONS_LOG_ENTRIES=120` (`:14,79`), but `operationsLogCoverage` (`:250-262`) and `allDueRecords` (`:219-242`) iterate all completed orders with no age bound; late-season coverage decays for a diligent agent. Applies to stage(s) 3.

**Fix.** Restrict the coverage denominator and due list to the retention window, or retain a per-order marker outside the bounded note list.

**Positive regression scenario (proposed).** Coverage stays 100 after 120+ correctly filed entries.

**Negative regression scenario (proposed).** A genuinely missing recent record still lowers coverage.

### L-38-4 — Low — `fileOperationsLog` truncates `note` to 200 chars (`:201`) and rejects `action` over 64 (`:181`) but echoes no truncation flag/count

**Finding (source-verified).** `fileOperationsLog` truncates `note` to 200 chars (`:201`) and rejects `action` over 64 (`:181`) but echoes no truncation flag/count. Applies to stage(s) 2.

**Fix.** Echo `truncated:true` or `noteChars` in `data.entry` when shortened.

**Positive regression scenario (proposed).** Agent sees that a long note was shortened.

**Negative regression scenario (proposed).** Over-length action still fails with `VALIDATION_ERROR`.

### E-38-1 — Economic — No fixed-seed persona run; committed reference belongs to the scripted driver

**Finding (source-verified).** No fixed-seed persona run; committed reference belongs to the scripted driver. Applies to stage(s) 7.

**Fix.** Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare penalty and credit totals.

**Positive regression scenario (proposed).** Complete records yield higher persona NAV than the gap control.

**Negative regression scenario (proposed).** Seed-1 reference loss is not attributed to this persona.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **M-38-3 — unwired executeCommand (reclassified intentional) — resolved (source-verified).** Closed by: engine/commands.ts#executeCommand intentionally unwired; auto-record callers live (scheduler/index.ts:2090, registry/scheduler.ts:1023).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`, `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `src/farmbench/engine/commands.ts#executeCommand`. Changed files: `src/farmbench/engine/observe.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/letters.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
