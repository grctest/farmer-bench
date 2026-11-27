# Stage 1: Orientation

Verify GDD, soil temperature, predicted flowering, local frost/rain, optimum windows, replant feasibility and insurance status are visible before the filing deadline.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_field_status`, `get_field_microclimate`, `get_crop_guide`, `get_weather_forecast` are single provider-visible `observe/*` entries in `observabilityToolEntries`/`observeToolEntries`. `get_replant_advice` is observability.ts:2426-2485; `get_insurance_status` is in observe.ts.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | observability.ts#observabilityToolEntries; observe.ts#observeToolEntries | source-verified | Pass |
| Reachable | registry.ts#availableToolsForState:714 | source-verified | Pass — phase `*` |
| Executed | observability.ts#getReplantAdvice:2436 | source-verified | Pass — read-only |
| Effective | observability.ts:2447-2454 caller `plantingDay` | source-verified | Partial — V28-02 |
| Observable/recovery | observability.ts:2469-2485 enablingTool | source-verified | Pass |
| Settled/durable | N/A read-only | source-verified | N/A |
| Repeatable | registry.ts#TOOL_REGISTRY:634 | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `get_field_status` (`*`), `get_field_microclimate` (`*`), `get_weather_forecast` (`*`), `get_crop_guide` (`*`), `get_replant_advice` (`*`), `get_insurance_status` (`*`)
- **Registration and availability predicate:** Unique registry entries; `TOOL_BY_NAME` throws on duplicates (registry.ts:634-644); domain `observe`, phase `*`; `availableToolsForState` filters phase and active domains.
- **Handler / dispatcher validation & normalization:** `validateToolArgs` (tool-validation.ts:39-70) and `normalizeToolArgKeys` (registry-types.ts:325) precede the read-only handlers; `invokeTool` (dispatcher.ts:832) routes them.
- **Engine mutation:** No engine mutation; `getReplantAdvice` reads `field.cropStand` and prefers caller `plantingDay` over `stand.plantingDay` (observability.ts:2447-2450).
- **Scheduler / Night caller:** No scheduler or Night caller; observations are synchronous reads.
- **Persisted state and invariants:** Persisted stand fields `plantingDay`, `emergedPlantsPerAcre`, `gddTarget`; invariants asserted at Night close.
- **Observation / alert / recovery:** Returns `replantRecommended`, `replantFeasible`, `enablingTool: plant` (observability.ts:2482-2485).
- **Ledger / NAV settlement:** No ledger/NAV effect.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V28-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
