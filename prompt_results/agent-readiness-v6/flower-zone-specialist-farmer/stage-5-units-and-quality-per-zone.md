# Stage 5 — Units and quality per zone — flower-zone specialist

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard` (zones require `realism_v1`), `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Effective | zone yield factor | `engine/field-zones.ts#fieldZonesYieldFactor` | per-zone yield multiplier live | source-verified |
| Effective | quality | `engine/crop-zones.ts#withStandTelemetry`, `engine/phenology.ts#dailyQualityProduct` | stand telemetry + accumulated quality | source-verified |
| Effective | stem unit | `engine/flower-contract.ts#FLOWER_SALE_UNIT='bunch'`, `engine/postharvest.ts#lotQuantityKg`, `engine/storage-logistics.ts#isRootWeightUnit` | flower lot stays `bunch`; kg/root-weight only for mass paths | source-verified |

## Trace

- **Exposed / reachable:** zone yield and quality are state-derived.
- **Executed / effective:** no `bu` fallback converts a flower lot; unit derives from crop id.
- **Observable:** no flower-specific zone quality alert (ZO-05).
- **Settled / repeatable:** no runtime replay.

## Gaps

- AUD-02 (Medium) heat not flower-aware; ZO-05 (Medium) no zone quality readout.

## Verdict rationale

Units and quality per zone are sound in source; partial for the heat-rule and observation gaps.
