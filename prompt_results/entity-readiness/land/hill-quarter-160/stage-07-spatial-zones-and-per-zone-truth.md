# Stage 07 — Spatial zones and per-zone truth (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Trace zone bounds, commit, zone soils/histories, roll-up and realism_v1 observation.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `field-zones.ts#FIELD_ZONES_MIN=1`, `#FIELD_ZONES_MAX=6`, `#ZONE_YIELD_POTENTIAL_MIN=0`, `#ZONE_YIELD_POTENTIAL_MAX=200`, `#ZONE_ACRES_TOLERANCE=0.01` (lines 27-36) and `#assertFieldZones`, `#buildFieldZonesFromSamples`, `#buildFieldZonesFromPlan`, `#createFieldZones` are live (source-verified).
- `zoneHistories`, `rollupZoneScalars` and `fieldZonesYieldFactor` are committed to state/read views (field-zones.ts:543-544); `realism/zone-nav.ts#zoneCropValues` and `realism/zone-observation.ts#zoneBriefingAlerts` exist (source-verified).
- The roll-up factor is not consumed by yield/NAV settlement (F-05); per-zone yield reaches stands through validateZonePlant (source-verified).
- Absent zone keys leave standard runs bit-identical by the realism contract (README.md:14) (committed-artifact).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Zone bounds/assert | engine/field-zones.ts:27-36,68 | source-verified | yes |
| Zone rollup read-only | field-zones.ts:543-544 | source-verified | F-05 |
| Standard bit-identical | README.md:14 | committed-artifact | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Trace zone bounds, commit, zone soils/histories, roll-up and realism_v1 observation.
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
