# Stage 3 — No-spray / no-fert tending — minimum-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `scout_field`, `spray_field`, `createSprayWorkOrder`, `createFertilizerWorkOrder` | `engine/agronomy.ts#createAgronomySystem`, `tools/registry-work-orders.ts` | generic spray/fert tools live; skipping them is allowed | source-verified |
| Effective | pest pressure | `engine/agronomy.ts#fieldPestQuality` | quality accumulates from field/pest state | source-verified |
| Effective | quality product | `engine/phenology.ts#dailyQualityProduct` | withheld inputs reduce `cumulativeQuality` | source-verified |
| Effective | heat | `engine/crop-zones.ts#floweringHeatGroup` | no flower branch (AUD-02) | source-verified |
| Observable | alerts | `engine/observe-alerts.ts#domainObservationAlerts` | generic stand alerts remain actionable | source-verified |

## Trace

- **Exposed / reachable:** the agent can deliberately avoid spray/fert work orders.
- **Executed:** `dailyQualityProduct` and pest quality are live per tick.
- **Effective:** withheld inputs do change live quality that `flowerHarvestGrade` consumes; the dedicated heat gate is missing.
- **Observable / recoverable:** generic alerts; no runtime replay.

## Gaps

- AUD-02 (Medium): flower heat pressure only via generic weights.

## Verdict rationale

Input withholding is consequential, not cosmetic, but the flower heat rule is absent.
