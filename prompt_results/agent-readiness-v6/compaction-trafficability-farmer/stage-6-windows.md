# Stage 6 — Windows

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/work-windows.ts#workWindowToolEntries; schema: enable is terminal; no disable action | source-verified |
| Reachable | Partially functional | * read / M-A-E mutation | source-verified |
| Executed | Partially functional | workWindowForDay, advanceWorkWindowNight, assessWorkWindow, workWindowAlerts, workWindowGate (engine/work-windows.ts); Night caller: advanceWorkWindowNight via createLaborSystem (engine/labor-system.ts:697), owner-only | source-verified |
| Effective | Partially functional | Smoke/lightning/trafficability statuses for spray/harvest/outdoor work; default-enabled caching | source-verified |
| Observable and recoverable | Partially functional | workWindowAlerts + fieldDecisionProjection; source symbols: tools/registry/work-windows.ts#workWindowToolEntries | source-verified |
| Settled and durable | Partially functional | No direct cash; state/invariants: Window cache persisted | source-verified |
| Repeatable and economical | Partially functional | Only read and enable actions exist (work-windows.ts:35-61); no public disable/reset, so enabling is terminal for the season (CT-04). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_work_windows action=read and enable (M/A/E), get_field_microclimate (*) | source-verified |
| Exact schema (aliases / required / alternatives) | enable is terminal; no disable action | source-verified |
| Registration entry (exactly one) | tools/registry/work-windows.ts#workWindowToolEntries | source-verified |
| Availability predicate | * read / M-A-E mutation | source-verified |
| Handler | workWindowForDay, advanceWorkWindowNight, assessWorkWindow, workWindowAlerts, workWindowGate (engine/work-windows.ts) | source-verified |
| Engine mutation | Smoke/lightning/trafficability statuses for spray/harvest/outdoor work; default-enabled caching | source-verified |
| Scheduler / Night caller | advanceWorkWindowNight via createLaborSystem (engine/labor-system.ts:697), owner-only | source-verified |
| Persisted state and invariants | Window cache persisted | source-verified |
| Observation / alert | workWindowAlerts + fieldDecisionProjection | source-verified |
| Ledger / NAV settlement | No direct cash | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Only read and enable actions exist (work-windows.ts:35-61); no public disable/reset, so enabling is terminal for the season (CT-04). source-verified.

## Findings touching this stage

- **CT-04 [Low, OPEN]** — Work-window enable is terminal with no public reset

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
