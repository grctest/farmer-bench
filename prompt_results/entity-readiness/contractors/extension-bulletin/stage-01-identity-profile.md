# Stage 1: Identity and published profile — extension bulletin

**Stage verdict: Fully functional.** The `extension_bulletin` row is exact and distinct from the paid and neighbour sources.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Published row | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES:64-73` | source-verified | 0.78 accuracy, 0.02 bias, 0¢, lag 3, 0.25 owner-hours, no conflict |
| Resolution | `src/farmbench/engine/info-network.ts#adviceSource:137-145` | source-verified | exact id; unknown → `UNKNOWN_ID` |
| Handler publication | `src/farmbench/tools/registry/info-advice.ts:313-350,585-613` | source-verified | all profile fields from state |

## Complete end-to-end trace

- Registration: one `get_advice` entry in `src/farmbench/tools/registry/info-advice.ts:201-631`, merged into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:49,135`; domain `observe`, phase `*`, `readOnly:false`; `exportToolSchemas` (`registry.ts:802`) builds from `providerVisibleTools` with no shadow/placeholder entry.
- Schema: `inputSchema` (`info-advice.ts:213-237`) admits `action`, `source`/`sourceId`/`source_id`, `topic`, `signalRef`, `adviceReadId`/`read_id`, crop/field/herd/lot/machine/order/worker/work_order ids and `yearIndex`/`fromDay`/`toDay`; fallbacks in `src/farmbench/tools/input-schema-fallbacks.ts:173,843`.
- The no-source branch publishes all eight profiles so the more accurate but slower free source is comparable (`:313-329`).
- Observation: `adviceSignalView` via `src/farmbench/engine/observe-views.ts:1253`, stale-read alert with enabling tool at `src/farmbench/engine/observe-alerts.ts:1749-1766`, retained reads at `src/farmbench/engine/observe.ts:2490-2491`; the no-source branch publishes every source profile (`:313-350`).

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
