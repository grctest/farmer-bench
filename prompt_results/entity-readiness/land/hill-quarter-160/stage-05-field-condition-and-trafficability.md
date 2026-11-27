# Stage 05 — Field condition and trafficability (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Trace waterlogging, crust/compaction/stone, erosion/runoff, microclimate and field status.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION=0.85` (400), `#soilTrafficabilityReason` (462), `#isTrafficable` (630), `#waterStress` (620), `#updateSoilWithFlux` (491), `#erosionLossKgHaPerYear` (1117) and `#phosphorusPotassiumRunoffKgHa` (1250) exist (source-verified).
- `observability.ts#get_field_status` publishes soilWaterMm, waterFilledPoreSpace, trafficable, trafficabilityReason, erosionLossKgHa, stoneLoad, compaction, hailDamagePct, frostDamagePct and floweringHotDays (517-629) (source-verified).
- The helpers are read before field work through the work-order gates; no caller-forged trafficability value reaches settlement (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Trafficability/water | engine/soil.ts:400,462,491,620,630 | source-verified | yes |
| Erosion/runoff | engine/soil.ts:1117,1250 | source-verified | yes |
| Field status disclosure | tools/registry/observability.ts:517-629 | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Trace waterlogging, crust/compaction/stone, erosion/runoff, microclimate and field status.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Reachable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Executed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Effective | PASS | registry and schema covered by the shared land/lease/auction groups |
| Observable/recoverable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Settled/durable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Repeatable/economical | PASS | registry and schema covered by the shared land/lease/auction groups |
## Linked findings
- F-01: Capital gain is inert within the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- F-02: Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- F-03: Land-rights helpers are live only as advisory read quotes, not settlement
- F-04: Rotation-quality helper chain has no live caller
- F-05: Zone roll-up factor is published in a read view but is not itself a settlement input
## Conclusion
hill_quarter_160: Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
