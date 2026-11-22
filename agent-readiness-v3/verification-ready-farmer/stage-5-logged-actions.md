# Stage 5 — Logged actions

**Intended behavior.** The operations log should be the evidence an inspection samples: filed entries feed verification checks, missing records become findings, coverage is observable, and retention is bounded. Design intent is in `lat.md/compliance-trade.md#Records and logbooks` and `lat.md/tool-domains.md#Schema fallbacks`; the implementation is `src/farmbench/engine/operations-log.ts#fileOperationsLog`, `#recordsDue`, and `#operationsLogCoverage`.

## What works now

- `file_log_entry` (domain `documents`, M/A/E) calls `fileOperationsLog`, which validates a 1–64 character action, derives a collision-free `LOG-<year>-<day>-<n>` id, defaults the actor to `owner`, truncates notes to 200 chars, and marks `filedByAgent:true` (`src/farmbench/engine/operations-log.ts:76-109`; tool at `src/farmbench/tools/registry/records.ts:20-46`). Append bounds retention to 120 entries (`:13,54-63`).
- Seed-1 probe: after `WO-001` completed, `get_records_status` showed `coveragePct:0, due:[{workOrderId:'WO-001',action:'plant',targetId:'F-001'}]`; after a matching `file_log_entry {action:'plant', targetId:'F-001'}` it showed `coveragePct:100, due:[]`. The log is genuinely read by coverage and due detection (`src/farmbench/engine/operations-log.ts:119-161`).
- An unrelated `spray` entry left the `plant` due item outstanding but did create a `missing_record:plant` finding when `verify_field` ran, proving checks sample the real log (stage 4).
- `operationsLogAlerts` feeds `buildObservation` (`src/farmbench/engine/observe.ts:914`), so a gap is visible before an inspection; `assertOperationsLogState` validates the seam (`src/farmbench/engine/state/invariants-extra.ts`, referenced by `lat.md/invariants.md#Foundation and extra`).
- `RECORDABLE_OPERATIONS` covers `plant`, `spray`, `fertilize`, `harvest`, and `till` (`src/farmbench/engine/operations-log.ts:17-23`), matching the crop duties an auditor cares about.

## What is broken or missing now

- **VRF-4 (High, still-open / CE-6): work orders do not file themselves.** `src/farmbench/engine/commands.ts:1` is marked `@intentional-unwired`; `executeCommand` is the only automatic appender (`commands.ts:56,72-80`) and has no dispatcher or work-order caller. `completeWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1053`) does not touch the log. Probe: `WO-001` completed, `get_records_status` still `coveragePct:0`, `operationsLog` absent from state.
- **VRF-1 (High): the log seam's absence is a free pass.** Because `loggedActions` is only passed when the seam exists (`scheduler.ts:569-575`), an agent that never files anything is invisible to verification; a partial logger is punished (stage 4).
- **VRF-8 (Low): `limit` is not in the provider-facing schema.** `get_records_status` reads `limit` (`records.ts:60`) and validation accepts it via `ALL_TOOL_ARG_KEYS`, but the generated schema props are drawn from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24,148`) and do not include `limit`, so a native schema-driven caller cannot bound the `due` list.
- **VRF-3 (High): filing a log entry does not close a chain-audit row.** Crop duties remain `missing` in `get_chain_audit` even at 100% records coverage; the two seams are not joined.
- **VRF-11 (High): coverage has no settlement.** `operationsLogCoverage` is used only by the read tool and has no NAV, conduct, or rankability consumer; a perfect year earns nothing (stage 7).

## Exact fixes

1. In `completeWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1053`), for operations in `RECORDABLE_OPERATIONS`, call `appendOperationsLogEntry` with `filedByAgent:false`, `action: order.operation`, `targetId: order.fieldId`, and `workOrderId: order.id`; reserve `filedByAgent:true` for `file_log_entry` so evidence provenance is preserved.
2. Always pass logged actions to verification as an array with empty default (see stage 4, fix 1), removing the seam-existence free pass.
3. Add `get_records_status: ['limit']` to `src/farmbench/tools/input-schema-fallbacks.json` under `tools` (or add `limit` to `COMMON_TOOL_ARG_KEYS`) and regenerate both fallback artifacts.
4. When a matching log entry closes a due record, also write the corresponding chain-audit row through `recordChainAudit`, and feed coverage into the conduct profile (VRF-3/VRF-5).
