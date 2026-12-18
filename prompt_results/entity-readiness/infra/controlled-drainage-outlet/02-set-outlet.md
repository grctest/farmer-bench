# Stage 2: Set outlet

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

**Claim tested.** `setDrainageOutlet` records free or controlled mode once with a unique field binding and the agent can set it through one tool family.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | One write family: `manage_water_ops` with `action: 'outlet'` (`src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, order 105.1). No separate `set_drainage_outlet` action; `get_drainage_status` / `get_drainage_risk` are reads only. |
| Reachable | PASS | `manage_water_ops` is `phase: 'M/A/E'`, has no `prerequisite`, and its closed schema (`schemaWithExtraArgs`) includes `action`/`verb`, `fieldId`/`field_id`, `mode`. |
| Executed | PASS | `case 'outlet'` validates `mode ∈ {free, controlled}` then calls `setDrainageOutlet`, which writes `outletControl` and `outletSetDay` into `field.drainage`. |
| Effective | PASS | Setting `controlled` raises `controlledDrainageRetention` above zero and lowers the effective coefficient; both feed the next tick's soil-water flux (stage 4). |
| Observable and recoverable | PASS | `get_drainage_status` projects `outletControl`, `outletSetDay`, `retentionPct`; field observation projects `outletControl` and a `drainageRetentionReadout` with `enablingTool: 'manage_water_ops'`. Any later `outlet` call overwrites the binding. |
| Settled and durable | PASS | The write is on `field.drainage`, which persists through the tick and year rollover; no cash posts and no duplicate record is appended (a second set rewrites the same field). |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; source shows repeated sets are idempotent rewrites, not stacked records. |

## Complete trace

| Element | Source symbol / value | Evidence class |
|---|---|---|
| Public tool | `manage_water_ops` `action: 'outlet'`, `fieldId`, `mode` (`src/farmbench/tools/registry/water-operations.ts:281-303`) | source-verified |
| Schema | `waterOpsInputSchema` = `schemaWithExtraArgs('manage_water_ops','water',{targetDay,...})` + `action`/`verb` enum of nine actions; fallback keys include `fieldId`, `field_id`, `mode`, `action`, `verb` (`src/farmbench/tools/input-schema-fallbacks.json`) | source-verified |
| Handler | `case 'outlet'` → `setDrainageOutlet(state, fieldId, mode)`; invalid mode returns `VALIDATION_ERROR` before any mutation | source-verified |
| Engine mutation | `src/farmbench/engine/water-operations.ts#setDrainageOutlet` — maps the single bound field to `{...item, drainage: {...drainage, outletControl: mode, outletSetDay: state.clock.day}}`; unknown field → `UNKNOWN_FIELD`; no drainage → `NOT_FOUND` + `enablingTool: 'install_tile'` | source-verified |
| Unique binding | `state.fields.map` writes exactly one field by id; no array append | source-verified |
| Night caller | `src/farmbench/engine/agronomy-field-weather.ts:305-326` reads `controlledDrainageRetention(field.drainage, day)` each quarter-day; `src/farmbench/engine/automation.ts#advanceDrainageNight` reads `field.drainage` on night | source-verified |
| Observation | `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status` → `outletControl`, `outletSetDay`, `retentionPct = controlledDrainageRetention(drainage, clock.day)*100`; `src/farmbench/engine/observe-views.ts#drainageRetentionReadout` | source-verified |
| Ledger effect | None (mode change is a free management setting; `costCents: 0` in `setDrainageOutlet` result) | source-verified |
| Invariant | `src/farmbench/engine/state/invariants-extra.ts#assertDrainageState` validates drainage bands but does **not** validate `outletControl` enum or `outletSetDay` range (see CD-OUTLET-INVARIANT in findings) | source-verified |

## Entity-specific checks

- **Mode recorded once with unique field binding.** Yes — one `fields.map` write keyed by `fieldId`; no secondary shadow tool or record. Source-verified.
- **Prerequisite enforced.** Without a tile record the handler returns `NOT_FOUND` and names `install_tile`. Source-verified.
- **No caller-supplied coefficient.** Schema and handler accept only `mode` beyond identity. Source-verified.

## Findings

- `CD-OUTLET-INVARIANT` (Low) and `CD-YEAR-SETDAY` (Low) — see [findings-and-fixes.md](findings-and-fixes.md); neither breaks the field binding in-year.

Back to the [pack index](README.md).
