# Audit pack — flower field zones (`flower_field_zones`) (`flower-field-zones`)

Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Overall verdict
**Partially functional**

## Technical support
Zoned-field machinery now carries two flower crops, per-zone plant/GDD advance, cut counters, bunch units with no bushel fallback and per-zone NAV — the dated "no flowers/counters/bunches" Critical premise is FIXED. Remaining: cut lots reuse one id across cuts with no per-cut history or enforced parity (F-07), no flower-cut work-order op/crew (F-08), and flower GDD targets fall back to 1200/10 (F-11).

## Economic results
Not established. Flower lots are bunch-denominated and settle through inventory/markets; cut parity, lot identity and economics are open and no fixed-seed run was probed.

## Persona / frame
AI agent playing a 365-day season growing cut flowers/ornamental sunflowers on zoned fields: builds zones, plants per zone, advances each zone to bloom, schedules/executes a cut per zone with a cutter/crew, grades unique bunch lots, observes per-zone weather, rolls up and carries rotation memory. Seed/ruleset/horizon not probed.

## Entity identity
Zoned fields for repeat-cut flowers: `cut_flowers`/`sunflower_flowers`, 1–6 zones, per-zone cut counters 1–4, bunch/stem lots.

## Stage index
- [Identity, catalog and zone creation](stage-01-identity-catalog-and-zone-creation.md)
- [Per-zone planting and identity](stage-02-per-zone-planting-and-identity.md)
- [Per-zone GDD, maturity and repeat-cut parity](stage-03-per-zone-gdd-maturity-and-repeat-cut-parity.md)
- [Zone weather, soil and trafficability](stage-04-zone-weather-soil-and-trafficability.md)
- [Zone-scoped cut work orders](stage-05-zone-scoped-cut-work-orders.md)
- [Bunch/stem units and the no-bushel-fallback rule](stage-06-bunch-stem-units-and-no-bushel-fallback.md)
- [Per-zone quality and unique lot IDs](stage-07-per-zone-quality-and-unique-lot-ids.md)
- [Heterogeneous-field rollup and observation](stage-08-heterogeneous-field-rollup-and-observation.md)
- [Rotation memory and repeat seasons](stage-09-rotation-memory-and-repeat-seasons.md)
- [Failure modes and recovery](stage-10-failure-modes-and-recovery.md)
- [Profit, invariants and repeatability](stage-11-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary
- **F-07** [High] — Flower-zone cut lots reuse one id across cuts; no per-cut history and no enforced four-cut parity
- **F-08** [Medium] — No flower-cut work-order operation or dedicated crew specialty binding
- **F-11** [Medium] — Flower zones fall back to a generic 1200 GDD / 10 °C base instead of published per-crop bloom targets

## Now-fixed vs dated audits
- FIXED: Documented-but-dead land-rights/crop-share/lease helpers now have production callers
- FIXED: Lease notice/renewal/renegotiation chain is live, not silent
- FIXED: Field status and auction reads expose soil class and parcel features
- FIXED: Zoned fields now reach NAV through per-zone stands
- FIXED: Flower crops, cut counters and bunch units are implemented

## Trace convention
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
