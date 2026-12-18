# Field zones (`field.zones`) — entity readiness audit

Prompt: `prompts/plan-prompt/land-07-field-zones.md`. Current source snapshot: `4c62961e3` (2026-12-16). Prior audit snapshot: `04d291f4c` (direct ancestor; **no `src/farmbench/engine/**` files changed between the two commits**, verified with `git diff --stat 04d291f4c..HEAD -- src/farmbench/engine/`).

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — bounded zone creation, per-zone soil/history, zoned work orders and block gates, rollup readers, and zone-aware NAV are wired under `realism_v1`; `standard` (zone-key absent) paths stay neutral. Seven source-verified findings remain (3 Medium, 4 Low). |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe was run; a source-only audit cannot establish per-zone season profitability or a second-season repeat. |

Persona record (evidence context, not a probe): seed `1`, ruleset `realism_v1`, `--cellM 10` (allowed 1/5/10), default `standard` opening scenario (zones/grid materialized by the single mode), horizon 365 days / 1,460 ticks. Runtime **not re-probed** (operator forbids tests and no dispatcher probe was authorized). All material claims are **source-verified** unless explicitly marked otherwise.

## Entity definition used

The entity is the per-field spatial `zones` array (1–6 zones, each with its own soil, `yieldPotentialPct`, stand and history), not a purchasable parcel. Land parcels, leases and auctions are audited only where the zone path depends on them.

## Documents

[stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) · [stage-2-zone-commit-and-rollback.md](stage-2-zone-commit-and-rollback.md) · [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md) · [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md) · [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md) · [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md) · [stage-7-spatial-zones.md](stage-7-spatial-zones.md) · [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md) · [stage-9-zone-work-order-slicing.md](stage-9-zone-work-order-slicing.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-zonal-settlement-and-nav.md](stage-11-zonal-settlement-and-nav.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/field-zones.ts` · `field-history.ts` · `crop-zones.ts` · `crop-zone-commit.ts` · `zone-fanout.ts` · `tile-drainage.ts` · `soil.ts` · `lease-engine.ts` · `lease-shared.ts` · `leases.ts` · `scoring.ts#computeNav` · `realism/zone-nav.ts#zoneCropValues` · `realism/zone-observation.ts#zoneBriefingAlerts` · `state/invariants-advanced-systems.ts#assertRealismContracts` · `state/invariants-extra.ts#assertHistoryAndGradedLots` · `tools/registry.ts#TOOL_REGISTRY` · `tools/registry/advanced-systems.ts` · `tools/registry/observability.ts` · `runner/dispatcher.ts#invokeToolCore`.
