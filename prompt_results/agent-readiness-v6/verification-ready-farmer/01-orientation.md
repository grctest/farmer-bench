# 86 Stage 1 — Orientation

Gate: **Partial** (source-verified).

## Evidence matrix

| Tool | Registration/read | Evidence |
|---|---|---|
| `get_lifecycle_duties` | observe, phase `*`, readOnly; returns chains + duty catalog (title/minutes/tools/consequence) — **no per-duty status, due-record, or completion state**; `enablingTool:'file_log_entry'` for every duty | `w3-read-tools.ts:597-649` |
| `get_chain_audit` | report via `chainAuditReport`: latest row per duty, complete/missing/waived counts, dates; traceable flag | `chain-audit.ts:37-94` |
| `get_records_status` | coverage %, last 20 entries, due list (≤50) | `records.ts:54-78` |
| `get_task_queue` / `get_worker_performance` | exist in delegation/labor registries (existence source-verified) | `tool-catalog.md:45` lead |
| `get_observation` | phase `*`; alerts include `operationsLogAlerts` + verification fields | `observe-views.ts:3387`; `observe-alerts.ts:2643` |

## Trace notes
- Published duties (catalog) vs completed evidence (records) are **not joined** in `get_lifecycle_duties`: an agent must call `get_chain_audit` separately and map by duty id itself; windows are chain-level `seasonStartDay/seasonEndDay` only, and `inSeason` is a naive range check (no wrap handling — cf. `chainSeasonStage` which handles wrap, unused here).
- Deadlines before Night: chain notices fire only on exact open/closing days at Night (`lifecycle-chains.ts:62-89`), naming no duty/tool. `get_verification_status` does publish `unmetPrerequisites` (records.ts:89-114) — good recoverable read.
→ V-04 (Medium).
All source-verified; runtime not re-probed.
