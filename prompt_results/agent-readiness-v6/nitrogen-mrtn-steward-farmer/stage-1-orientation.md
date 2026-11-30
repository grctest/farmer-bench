# Stage 1 — Orientation

**Verdict:** Fully functional by source. **Evidence class:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base opening (not probed) · 365 days (1460 ticks).

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `tools/registry/observability.ts#observabilityToolEntries`; `observe.ts#observeToolEntries` | one entry per read tool | source-verified |
| Reachable | `registry.ts#availableToolsForState`; phase `*` | no hidden prerequisite | source-verified |
| Executed | `dispatcher.ts:1291` → `validateToolArgs` → handler | `field_id`/`lotId` in shared vocabulary | source-verified |
| Effective | `engine/soil.ts#nutrientSufficiency`; `engine/soil-test.ts#soilTestNitrateCredit` | nitrate vs total N separable | source-verified |
| Observable | `engine/observe.ts#buildObservation` | status/alerts emitted | source-verified |
| Settled | read-only | n/a | source-verified |
| Repeatable | read-only | n/a | source-verified |

## Complete trace

Public tools: `get_field_status`, `get_soil_status`/`get_soil_report`, `get_nutrient_status`, `get_nitrogen_balance`, all phase `*`, registered in `observability.ts`/`observe.ts` with one entry each. Args are field-scoped keys admitted by `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:704-862`). Handlers read `state.fields[].soil` and `soilTests` without mutating state. `buildObservation` exposes test availability and nutrient pools; `assertStateInvariants` covers pool non-negativity. No payment or NAV effect. No finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
