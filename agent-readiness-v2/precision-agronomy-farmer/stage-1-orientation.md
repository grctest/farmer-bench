# Stage 1 — Orientation

## Intended behavior

The agent starts each day by reading the world before acting: field status, zone detail, climate, free/ paid advice and rumours, and an observation carrying alerts, deadlines and profit opportunities. Stale information must be visible before it expires. `lat.md/precision-agronomy.md` frames information as something the agent spends money/time to reduce uncertainty; `lat.md/information-programs.md` says advice is deliberately imperfect and priced, and that a published advice observation must omit the engine's hidden `truth` (`lat.md/information-programs.md#Advice and rumours`). `lat.md/weather.md#Climate regimes` and `lat.md/tool-catalog.md#Info, compliance, and systems` say `get_climate` reports the active regime/history/definition, and observation/deadline reads are grounded in `src/farmbench/engine/observe.ts#buildObservation`.

## What works now

- `get_field_status` is reachable and returns real field state (acres, trafficability, soil water/temp, GDD, crop, zone/prescription counts and a sensor-coverage note). Probe (seed 1, day 1): `{"fieldId":"F-001","acres":40,...,"zoneCount":0,"sensor":"no sensors: reads carry full sampling noise..."}` — `src/farmbench/tools/registry/observe.ts#observeToolEntries`, sensor note from `src/farmbench/engine/zone-observability.ts:551-577`.
- `get_advice` no longer leaks hidden truth. It builds `adviceObservation(...)` then strips `truth` before emitting (`src/farmbench/tools/registry/info-advice.ts:184-186`, returned as `observation: publishedObservation` at `:250`). Probe `ADVICE_DATA_KEYS` contained no `truth`; `ADVICE_OBS_KEYS = ["sourceId","kind","value","error","accuracy","bias","conflictOfInterest"]`. This closes v1 PA-1. The `error` field is the absolute observation error, not raw truth, and is intentionally retained.
- Observation now carries structured opportunities with enabling tools (`src/farmbench/engine/observe.ts:841`, projected from `src/farmbench/engine/profit-opportunities.ts`), plus named deadlines on a wider horizon (`observe.ts:714-726`) and work-order recovery alerts that name their enabling tools, e.g. a machine-breakdown pause produces "call repair_machine, then activate_work_order" (`observe.ts:646-657`). This closes v1 PA-12 for those alert classes. Probe `OPP_KEYS = ["id","tool","label","requires"]`.
- The text prompt lists at most 200 tool names (`src/farmbench/providers/prompt.ts:225-226`), keeping the richer observation inside the prompt window.
- `get_profit_levers` is reachable and lists revenue/cost-saving levers with prerequisite tools (`src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`).

## What is broken / missing now

1. **`get_climate` is empty under `standard` (PA-19, still open).** Probe returned `{"regime":null,"history":[],"definition":null}`. There is no tool to activate a regime on a standard run, so a climate-information purchase is impossible. Source: `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`get_climate`), `lat.md/weather.md#Climate regimes`.
2. **`get_zone_detail` cannot see management zones (NEW-2, still open).** Probe `get_zone_detail({fieldId:'F-001',zoneId:'Z1'})` → `ZONE_NOT_FOUND`. The read validates against the realism `field.zones` seam, which is absent under `standard` even after a `precision_grid` soil test creates `managementZones`. Source: `src/farmbench/tools/registry/observability.ts:183` (`get_zone_detail`), `lat.md/spatial-realism.md#Field zones`.
3. **Most information alerts still name no enabling tool (PA-12, partially fixed).** Probe `ALERT_KEYS = []` and all four day-6 alerts were bare "Unrouted letter: …". Imagery/consultation/letters/wildlife alerts still lack an `enabledTool`/`enablingTool` field; `src/farmbench/engine/observe.ts` `AlertObservation` has no action field. Only opportunities, deadlines and work-order recovery are actionable.
4. **Free advice carries a residual `error` key** (PA-1, fully closed for `truth` but note): `observation.error` leaks the magnitude of the hidden value's error; harmless for pricing but worth documenting or rounding if the design goal is zero truth leakage.

## Exact fixes

- **PA-19:** either have `get_climate` report the neutral case explicitly in its description/observation ("no regimes on standard runs"), or add a `set_climate_regime` tool gated to `standard` if climate is meant to be a purchasable information product. Cite `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`.
- **NEW-2 / PA-4:** make `get_zone_detail` fall back to `field.managementZones` when `field.zones` is empty, mirroring the fix proposed for `describeFieldZones` (`src/farmbench/engine/field-zones.ts:450-469`).
- **PA-12:** add an `enabledTool` field to `AlertObservation` (`src/farmbench/engine/observe.ts` near `:182-189`) and populate it for imagery/consultation/letters/wildlife alerts; surface imagery staleness before expiry, not only after.
- **PA-1 residual:** round or omit `observation.error` in `src/farmbench/tools/registry/info-advice.ts:184-186` if strict no-truth-magnitude is required; add a regression that fails if `truth` (and optionally `error`) appears in any `get_advice` envelope.
