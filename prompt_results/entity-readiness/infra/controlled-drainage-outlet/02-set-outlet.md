# 2. Set outlet

## Scope

`setDrainageOutlet` records a `free` or `controlled` mode once on a unique field binding and exposes it to the persistence, observation and physics paths.

## Gate

**Pass (source-verified).** Runtime path not re-probed; audit configuration seed `scenario-farm-year`, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days.

## End-to-end trace

| Trace element | Current source | Evidence class |
|---|---|---|
| Public tool | `manage_water_ops action:outlet` (`src/farmbench/tools/registry/water-operations.ts:287-300`) | source-verified |
| Handler | `mode` validated to exactly `free` or `controlled`; anything else returns `VALIDATION_ERROR` (`:288-295`) | source-verified |
| Mutation | `setDrainageOutlet` writes one field record: `drainage: { ...drainage, outletControl: mode, outletSetDay: state.clock.day }` (`src/farmbench/engine/water-operations.ts:768-783`) | source-verified |
| Idempotency | The tool-layer branch is a single write; re-sending the same mode rewrites the same two keys with no duplicate record, no cash and no counter | source-verified |
| Night caller | The persisted mode is consumed on every agronomy tick by `drainageRetentionFactor` (`src/farmbench/engine/agronomy-field-weather.ts:295-303`) and by `advanceDrainageNight` (`src/farmbench/engine/automation.ts:363`) | source-verified |
| Observation | `get_drainage_status` projects `outletControl`, `outletSetDay` and `retentionPct` (`src/farmbench/tools/registry/infrastructure.ts:1107-1112`); `get_field_status` projects `outletControl`, `outletSetDay`, `outletBlocked` and a `drainageRetention` readout (`src/farmbench/engine/observe-views.ts:5668-5680`, `:1032-1048`, `:6083`) | source-verified |
| Ledger effect | None — `costCents: 0`, no `postLedgerEntry` call | source-verified |
| Source symbol | `setDrainageOutlet` / `controlledDrainageRetention` | source-verified |
| Money/value side effect | `fieldTileValueCents` prices the tile at `condition × effective/design`, so switching to `controlled` immediately lowers holding NAV (see 05-consequence.md) | source-verified (arithmetic) |

## Evidence matrix

| Gate item | Required | Observed | Class |
|---|---|---|---|
| Exposed as one tool family | `manage_water_ops` with `outlet` action | yes, single entry, no shadow tool | source-verified |
| Mode validated | `free` or `controlled` only | `:288-295` | source-verified |
| Unique field binding | Single record by `item.id === fieldId` | `water-operations.ts:769-781` | source-verified |
| Persisted state survives tick/year | Stored on `field.drainage`; no per-tick reset | `water-operations.ts:774-778` | source-verified |
| Observable | `get_field_status` and `get_drainage_status` both disclose mode | `observe-views.ts:5678`, `infrastructure.ts:1107` | source-verified |
| Recoverable / reversible | A later `outlet` call overwrites mode; `free` zeroes retention | `water-operations.ts:768-783`, `:838` | source-verified |

## Verdict for this stage

**Pass** at source level: one tool family, complete mode validation, one persisted field record with a unique binding, disclosed in both observation surfaces, zero ledger cost. Runtime not re-probed.
