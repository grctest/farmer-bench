# Field history and rotation memory (`fieldHistory`/`zoneHistories`) — entity readiness audit

Prompt: `prompts/plan-prompt/land-08-field-rotation-history.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — bounded four-season history, zone merge, rotation penalty/credit and planting quality are live; the consecutive-crop penalty is applied twice on zoned fields and the merged field view can lag. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) · [stage-2-history-write-and-bounding.md](stage-2-history-write-and-bounding.md) · [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md) · [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md) · [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md) · [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md) · [stage-7-spatial-zones.md](stage-7-spatial-zones.md) · [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md) · [stage-9-rotation-aware-planning.md](stage-9-rotation-aware-planning.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-history-durability-and-invariants.md](stage-11-history-durability-and-invariants.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/field-history.ts` · `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` · `src/farmbench/engine/agronomy.ts:2038-2042` · `src/farmbench/engine/crop-zones.ts` · `src/farmbench/engine/state/invariants-extra.ts:2169` · `src/farmbench/engine/observe.ts#buildObservation`.
