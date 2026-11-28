# Stage 3 — Bloom and tending — cut-flower farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime behavior **not runtime-probed**. Audit control: seed 1 (not executed), ruleset `standard`, opening scenario `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `scout_field`, `spray_field`, `irrigate_field`, `manage_greenhouse`, `release_beneficials` | `tools/registry.ts#TOOL_REGISTRY`, `tools/registry-work-orders.ts` | generic intervention tools cover flower fields | source-verified |
| Effective | bloom stage | `engine/phenology.ts#stageForGdd`, `FLOWERING_GDD_FRACTION` | flower stands reach `flowering`; harvest gate requires it | source-verified |
| Effective | heat pressure | `engine/crop-zones.ts#floweringHeatGroup`, `engine/timing-curves.ts#FLOWERING_HEAT_RULES` | **no flower branch/key** — generic quality weights only | source-verified |
| Effective | quality snapshot | `engine/phenology.ts#dailyQualityProduct`, `engine/flower-quality.ts#evaluateFlowerQuality` | stand health accumulated into flower grade inputs | source-verified |
| Observable | alerts | `engine/observe-alerts.ts#domainObservationAlerts` | generic stand alerts; no flower-heat alert | source-verified |

## Trace

- **Exposed / reachable:** intervention tools are provider-visible and phase/domain gated.
- **Executed:** work orders bind resources and settle through `applyCropWorkOrderCompletion`; label/REI and weather windows are generic gates.
- **Effective:** inputs change `cumulativeQuality`, which `flowerHarvestGrade` consumes at cut time — but the dedicated flowering-heat gate is missing for flowers (AUD-02).
- **Observable / recoverable:** generic alerts; no runtime probe.
- **Settled / durable:** quality persists on the stand between cuts.

## Gaps

- AUD-02 (Medium): add flower branches to `floweringHeatGroup` and `FLOWERING_HEAT_RULES`.

## Verdict rationale

Bloom staging and generic tending reach live quality; the absent flower heat rule means the premium heat effect is only partially implemented.
