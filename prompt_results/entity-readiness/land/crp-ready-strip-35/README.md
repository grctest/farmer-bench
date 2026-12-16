# CRP-ready strip 35 (`crp_ready_strip_35`) — parcel readiness audit

Prompt: `prompts/plan-prompt/land-05-crp-ready-strip-35.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — program-eligible identity, soil/cover effects, history, zones, drainage and sale paths exist; acquired fields lose `program_eligible`, CRP enrollment effects are response-only (Night recomputes), and no CRP NAV bucket exists. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, opening scenario `standard`, horizon 365 days. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) · [stage-2-acquisition-and-tenure.md](stage-2-acquisition-and-tenure.md) · [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md) · [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md) · [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md) · [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md) · [stage-7-spatial-zones.md](stage-7-spatial-zones.md) · [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md) · [stage-9-auction-and-neighbours.md](stage-9-auction-and-neighbours.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-sale-capital-gain-lien.md](stage-11-sale-capital-gain-lien.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/catalog/data/parcels.json` · `src/farmbench/engine/programs.ts#fsaEligibilityForState` · `#crpEnrollmentEffects` · `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` · `src/farmbench/engine/soil.ts#coverFractionForField` · `#nitrateLeachingKgHa` · `src/farmbench/tools/registry/leases.ts` · `src/farmbench/tools/registry/land-auctions.ts` · `src/farmbench/engine/scoring.ts#computeNav`.
