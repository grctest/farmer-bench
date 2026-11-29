# Findings and fixes — records-and-logbook farmer (re-run 2026-11-29)

**Current source HEAD `b170effb`.** Every prior finding's exact symbol was re-opened; `operations-log.ts` is byte-stable in the relevant ranges since `b22a8a34`. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled. Persona: seed `--seed 1` (not executed), `standard`, default opening, 365 days.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| M-38-1 | Medium | 3 | `allDueRecords` treats an order as recorded when any log entry has the same `action` and `targetId` (`operations-log.ts:229-232`); `entry.workOrderId` is never compared, so one generic entry can clear several completed orders. | src/farmbench/engine/operations-log.ts#allDueRecords:219 / #recordsDue:245 | source-verified | Require `entry.workOrderId === order.id`, falling back to action/target only for explicitly referenced manual entries. | One entry per completed order; coverage equals true per-order evidence. | Filing one entry cannot satisfy two different completed orders. |
| M-38-2 | Medium | 3 | `appendOperationsLogEntry` slices to `MAX_OPERATIONS_LOG_ENTRIES=120` (`:14,79`), but `operationsLogCoverage` (`:250-262`) and `allDueRecords` (`:219-242`) iterate all completed orders with no age bound; late-season coverage decays for a diligent agent. | src/farmbench/engine/operations-log.ts#appendOperationsLogEntry:74 / #operationsLogCoverage:250 | source-verified | Restrict the coverage denominator and due list to the retention window, or retain a per-order marker outside the bounded note list. | Coverage stays 100 after 120+ correctly filed entries. | A genuinely missing recent record still lowers coverage. |
| L-38-4 | Low | 2 | `fileOperationsLog` truncates `note` to 200 chars (`:201`) and rejects `action` over 64 (`:181`) but echoes no truncation flag/count. | src/farmbench/engine/operations-log.ts#fileOperationsLog:176 | source-verified | Echo `truncated:true` or `noteChars` in `data.entry` when shortened. | Agent sees that a long note was shortened. | Over-length action still fails with `VALIDATION_ERROR`. |
| E-38-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; committed reference belongs to the scripted driver. | `docs/reference/scripted-year-baseline.json` (committed-artifact) | committed-artifact / source-only | Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare penalty and credit totals. | Complete records yield higher persona NAV than the gap control. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **M-38-1 — STILL OPEN (source-verified).** `allDueRecords` unchanged at `:219-242`.
- **M-38-2 — STILL OPEN (source-verified).** 120-entry cap and unbounded denominator unchanged.
- **M-38-3 — CLOSED AS INTENTIONAL (source-verified).** `commands.ts:1` declares `executeCommand` intentionally unwired; completion auto-record callers are live (`scheduler/index.ts:2090`, `registry/scheduler.ts:1023`).
- **L-38-4 — STILL OPEN (source-verified).** Silent truncation unchanged.

## Now-fixed / resolved items

- M-38-3 reclassified as intentional design, not a defect. **source-verified.**

## Not re-probed
No dispatcher run, `bun test`, check chain, script or live provider was executed; no runtime success or persona profitability is claimed.
