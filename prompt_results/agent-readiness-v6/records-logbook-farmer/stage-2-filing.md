# Stage 2: Filing — records-logbook farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

`file_log_entry` with actor/action/target/note; validation, daily identity, bounded retention, duplicate handling and agent-filed evidence status.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `file_log_entry` (`tools/registry/records.ts:40`) | source-verified |
| Provider schema / fallback | `action`, `actor`, `targetId`, `note` registered in fallback table | source-verified |
| Dispatcher validation | `action.trim()` length 1-64 → `VALIDATION_ERROR` otherwise (`operations-log.ts:180-183`) | source-verified |
| Handler | `fileOperationsLog` (176-209) → `appendOperationsLogEntry` (74-84) | source-verified |
| Engine mutation | Appends an entry with `filedByAgent:true`, `yearIndex`, `day`, `phase` | source-verified |
| Scheduler / Night caller | None required; synchronous | source-verified |
| Persisted state / invariants | Id `LOG-<year>-<day>-<suffix>` with a taken-id loop (186-192); retention `slice(-120)`; `assertOperationsLogState` | source-verified |
| Observation / alert | Filed entries removed from `recordsDue` once the action/target match exists | source-verified |
| Ledger / NAV / scoring | No cash posting; evidence affects verification outcomes | source-verified |

## Positive path

A valid entry is retained with a unique daily id and clears the matching due record.

## Negative / guard path

Empty or >64-char action fails non-destructively; `note` is silently truncated to 200 chars (line 201), which is bounded but loses detail.

## Exact source citations

- `src/farmbench/engine/operations-log.ts#fileOperationsLog`, `#appendOperationsLogEntry`
- `src/farmbench/tools/registry/records.ts#recordsToolEntries`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **L-38-4 (Low):** note truncation at 200 characters is silent; an agent cannot tell that evidence detail was dropped from the response.
