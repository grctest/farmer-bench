# 5. Tool registry parity

## Contract
The provider schema surface matches the registered tools and their declared argument schemas; no dead alias or phantom tool (`lat.md/tool-catalog.md#Provider schema surface`).

## Evidence (in-process probe)
```
tools (listTools / TOOL_REGISTRY)      538
schemas (exportToolSchemas)            546
schemaNotRegistered (8)                request_consultation, negotiate_lease, get_field_weather,
                                       get_planting_thermal_advice, get_rain_exposure,
                                       pause_spray, resume_spray, set_field_layout
registryNotInDocs (11)                 get_commit_integrity, get_commit_cursor, get_replay_frame,
                                       spread_pen_manure, cancel_specialty_contract,
                                       inspect_non_crop_policy, get_specialty_contract_status,
                                       settle_insolvency, remove_paddock,
                                       meter_standalone_generation, dispose_unsound_fish_lot
docsNotInRegistry (4)                  list_sensors, get_strip_trials, set_marketing_plan, negotiate_lease
```
- `findTool` resolves aliases via `ALIAS_TOOL_BY_NAME` and env aliases; `listTools()` returns only `TOOL_REGISTRY`, while `exportToolSchemas()` exports provider-visible tools including aliases.
- Command run: `bun run farmbench catalog check` → exit 0 (catalogHash `c820ea10...`, schemaVersion 1).

## What works
- Every registered tool has a schema (no schema-less registry tool).
- `findTool` and the registry refusals work; tool count in the registry is deterministic.

## Gaps
- **P1**: `exportToolSchemas()` returns 8 names that are not in `TOOL_REGISTRY` (alias tools), so a strict "schema surface == registry" parity check would fail; the contract relies on alias resolution instead.
- **P1**: No automated parity check exists in `scripts`/`package.json` `check` that compares the live registry/schema set to either `listTools()` or the documented reference data. Drift is silent.
- **P1**: Import-order fragility: importing `src/farmbench/tools/registry.ts` before `src/farmbench/index.ts` throws `ReferenceError: Cannot access 'WOOL_LB_PER_SHEEP_SHEARING' before initialization` at `src/farmbench/engine/animal-enterprises.ts:80` (a circular import). Importing `index.ts` first succeeds (1122 exports). Any consumer that imports a facet before the root can crash.
- **P2**: The documented provider schema surface and `docs:tools` are only generated, not validated (see stage 6).

## Fix
- Add a `scripts/check-tool-parity.ts` (wired into `check`) that (a) asserts every `exportToolSchemas()` name resolves via `findTool`, and (b) asserts every `listTools()` name has a schema.
- Break the `animal-enterprises.ts` → `livestock-husbandry.ts` circular dependency by moving `WOOL_LB_PER_SHEEP_SHEARING` into a leaf constant module (or defining it before the cross-import), so import order cannot cause a TDZ.
- Decide whether `listTools()` should include aliases (or document that it is registry-only) and make the parity check match.

