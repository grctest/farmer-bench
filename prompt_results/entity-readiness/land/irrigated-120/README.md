# Audit pack — irrigated 120 (`irrigated_120`) (`irrigated-120`)

Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Overall verdict
**Partially functional**

## Technical support
Premium A+ parcel with `irrigation_pivot`; parcel/lease/auction/drainage/zone/observation/sale loops are wired to live helpers, and water-right/irrigation gates act on the feature. Capital gain is inert in year 0, the financed down payment is caller-sized, and field-level rotation quality is live but per-zone rotation memory is not mirrored into the live penalty; zone roll-up is read-side.

## Economic results
Not established. Catalog price 680,000 c/ac, rent multiplier A+ = 1.12; year-1 revaluation jumps to 1,215,000 c/ac while year-0 gain is zero. No fixed-seed run was probed.

## Persona / frame
AI agent with premium A+ pivot ground: secures water and right, schedules by stage weight, winterises before day 280, watches burst pipe, decides buy/lease/keep. Seed/ruleset/horizon not probed.

## Entity identity
120 acres, soil A+, 680,000 c/ac, feature `irrigation_pivot`; rent multiplier A+ = 1.12.

## Stage index
- [Identity, catalog and discovery](stage-01-identity-catalog-and-discovery.md)
- [Acquisition and tenure](stage-02-acquisition-and-tenure.md)
- [Lease terms and renewal](stage-03-lease-terms-and-renewal.md)
- [Soil state and quality](stage-04-soil-state-and-quality.md)
- [Field condition and trafficability](stage-05-field-condition-and-trafficability.md)
- [Crop history and rotation memory](stage-06-crop-history-and-rotation-memory.md)
- [Spatial zones and per-zone truth](stage-07-spatial-zones-and-per-zone-truth.md)
- [Drainage and water interaction](stage-08-drainage-and-water-interaction.md)
- [Auction and neighbour competition](stage-09-auction-and-neighbour-competition.md)
- [Observation and alerts](stage-10-observation-and-alerts.md)
- [Sale, capital gain and lien](stage-11-sale-capital-gain-and-lien.md)
- [Profit, invariants and repeatability](stage-12-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary
- **F-01** [High] — Capital gain is inert in the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- **F-02** [High] — Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- **F-03** [Medium] — Land-rights helpers are live only as advisory read quotes, not settlement
- **F-04** [Medium] — Field-level rotation quality is live, but per-zone rotation memory is never mirrored into the live penalty
- **F-05** [Low] — Zone roll-up factor remains a read-side summary (zone-to-NAV settlement is now live)

## Now-fixed vs dated audits
- FIXED: Documented-but-dead land-rights/crop-share/lease helpers now have production callers
- FIXED: Lease notice/renewal/renegotiation chain is live, not silent
- FIXED: Field status and auction reads expose soil class and parcel features
- FIXED: Zoned fields now reach NAV through per-zone stands

## Trace convention
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
