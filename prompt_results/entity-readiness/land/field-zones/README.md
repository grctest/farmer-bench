# Field zones (`field.zones`) — entity readiness audit

Prompt: `prompts/plan-prompt/land-07-field-zones.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — bounded zone creation, per-zone soil/history, zoned work orders, rollup and NAV are wired under `realism_v1`, with `standard` determinism preserved; `zoneStandPlanterParity` has no live caller and the zone-history mirror can lag. |
| Economic viability | **Not verifiable** — no authorized fixed-seed `realism_v1` run. |

Persona record: seed `1`, `realism_v1`, `--cellM 10`, `standard` opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) · [stage-2-zone-commit-and-rollback.md](stage-2-zone-commit-and-rollback.md) · [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md) · [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md) · [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md) · [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md) · [stage-7-spatial-zones.md](stage-7-spatial-zones.md) · [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md) · [stage-9-zone-work-order-slicing.md](stage-9-zone-work-order-slicing.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-zonal-settlement-and-nav.md](stage-11-zonal-settlement-and-nav.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/field-zones.ts` · `src/farmbench/engine/field-history.ts` · `src/farmbench/engine/crop-zones.ts` · `src/farmbench/engine/zone-fanout.ts` · `src/farmbench/engine/crop-zone-commit.ts` · `src/farmbench/engine/scheduler/work-orders.ts` · `src/farmbench/engine/realism/zone-nav.ts` · `src/farmbench/engine/realism/zone-observation.ts` · `src/farmbench/engine/state/invariants-extra.ts` · `src/farmbench/engine/scoring.ts#computeNav`.
