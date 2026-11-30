# Stage 5 — Advanced tools

**Verdict: Read-only climate tool; no planning or control tools.**

## Design intent

`lat.md/tool-domains.md#Registry groups` and `lat.md/tool-catalog.md#Info, compliance, and systems` expect advanced-systems tools to be reachable on the public surface.

## What works

- [source-verified] `advancedSystemsToolEntries` (`tools/registry/advanced-systems.ts:2074-2099`) includes `climateTool` (read-only `get_climate`, order 114) alongside genetics, competitors and negotiation tools.

## What is broken or missing for the agent

- [source-verified] No `get_climate_plan` symbol exists in `src/**` or `lat.md/` (L8); the entry array has no crop/date planning tool and no regime-control tool. `input-schema-fallbacks.ts` has no `climate`/`regime` keyword entries, so a fallback schema will not advertise regime controls.

## How to fix

- Add a read-only `get_climate_plan` returning a crop/date sketch derived from `growing_season_shift_days` and `precipitation_multiplier`, with `enablingTool: 'plant_field'`, and register it in `advancedSystemsToolEntries`.

## Renewal (current source)

Stage remains weak: `advancedSystemsToolEntries` is still read-only (`get_climate`), with no `get_climate_plan` or regime-control tool in `src/`, `lat.md/` or fallback schema (F3). The agent cannot turn a regime label into a crop/date plan through tools.
