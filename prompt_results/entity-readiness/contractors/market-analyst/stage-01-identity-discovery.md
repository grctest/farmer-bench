# Stage 1: Identity, service ID and discovery — market analyst

**Stage verdict: Fully functional.** The `market_analyst` row is exact and unique, the tool is registered once and the no-conflict flag is published.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool + schema | `src/farmbench/tools/registry/info-advice.ts:201-237 / registry.ts#exportToolSchemas:802` | source-verified | one `get_advice` entry; schema admits all handler args and aliases |
| Published profile | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES:115-123` | source-verified | accuracy 0.6, bias 0.1, 50,000¢, lag 1, 0.25 owner-hours, sellsRecommendation=false |
| Unique resolution | `src/farmbench/engine/info-network.ts#adviceSource:137-145` | source-verified | exact id match; unknown throws → `UNKNOWN_ID` |
| No-conflict flag | `src/farmbench/engine/info-network.ts:41-43,115-123; info-advice.ts:321,613` | source-verified | `conflictOfInterest=false` published; no alias to dealer or weather service |

## Complete end-to-end trace

- Registration: one `get_advice` entry in `src/farmbench/tools/registry/info-advice.ts:201-631`, merged into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:49,135`; domain `observe`, phase `*`, `readOnly:false`; `exportToolSchemas` (`registry.ts:802`) builds from `providerVisibleTools` with no shadow/placeholder entry.
- Schema: `inputSchema` (`info-advice.ts:213-237`) admits `action`, `source`/`sourceId`/`source_id`, `topic`, `signalRef`, `adviceReadId`/`read_id`, crop/field/herd/lot/machine/order/worker/work_order ids and `yearIndex`/`fromDay`/`toDay`; fallbacks in `src/farmbench/tools/input-schema-fallbacks.ts:173,843`.
- Identity resolution: `adviceSource('market_analyst')` returns the single `kind:'analyst'` row (`:115-123`); the no-source branch publishes all eight profiles with `conflictOfInterest` (`:313-329`).
- Observation: `adviceSignalView` via `src/farmbench/engine/observe-views.ts:1253`, stale-read alert with enabling tool at `src/farmbench/engine/observe-alerts.ts:1749-1766`, retained reads at `src/farmbench/engine/observe.ts:2490-2491`; the no-source branch publishes every source profile (`:313-350`).
- Invariants/settlement: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191`) called by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:174`) inside `runTick`; fee is in `postLedgerEntry` and flows to NAV via `scoreFarmRun`.

## Findings at this stage

No stage-specific defect; all applicable gates pass.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
