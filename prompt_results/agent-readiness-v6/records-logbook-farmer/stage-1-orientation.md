# Stage 1: Orientation — records-logbook-farmer

## Stage verdict

Partially functional (status reads source-verified; runtime not re-probed)

## Scope

Coverage, retained entries, due work, filing deadlines and enabling tools readable before an audit samples them.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_records_status` (`documents`, `*`, readOnly), `get_observation` (`*`), `get_upcoming_obligations` (`finance`, `*`) | source-verified |
| Provider schema / fallback / aliases | Reads take `limit`/`horizonDays`; aliases mirrored at dispatch; `get_records_status` returns coverage and due items | source-verified |
| Dispatcher validation | Dispatcher phase/shape validation; read-only tools survive reflection | source-verified |
| Handler | `records.ts#get_records_status` → `operationsLogCoverage`/`recordsDue`; `finance.ts#get_upcoming_obligations` → `upcomingObligationItems` | source-verified |
| Engine mutation | No mutation on reads | source-verified |
| Scheduler / Night caller | Night compliance sweeps write notices/penalties that these reads surface | source-verified |
| Persisted state / invariants | Operations log entries, scheduled items and obligations bounded by the invariant hub | source-verified |
| Observation / alert | `operationsLogAlerts` and `buildObservation` expose gaps with `file_log_entry` as enabling tool | source-verified |
| Ledger / NAV / scoring | Reads do not post cash; NAV unchanged until a filing penalty or audit credit posts | source-verified |

## Positive path

An agent reads coverage percent, the last 20 entries, due recordable work and the 30-day payable wall before filing.

## Negative / guard path

On a fresh farm coverage is 100 with no entries; no hidden log or penalty is assumed.

## Exact source citations

- src/farmbench/tools/registry/records.ts#recordsToolEntries
- src/farmbench/engine/operations-log.ts#recordsDue#operationsLogCoverage
- src/farmbench/engine/observe.ts#buildObservation

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
