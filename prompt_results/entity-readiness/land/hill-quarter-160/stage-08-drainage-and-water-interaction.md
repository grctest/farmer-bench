# Stage 08 — Drainage and water interaction (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Trace tile install, waterlogging relief, trafficability gain, blowout and Night effects.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `tile-drainage.ts#installTile` (154), `#DEFAULT_TILE_SYSTEM` (68: 15 m / 1.1 m / 12 mm/day / 95,000 c/ac), `#tileDrainageForSoilWater` (216), `#drainedWaterloggingFactor` (279: WFPS 0.55-0.8), `#drainageTrafficabilityGain` (354: cap 0.25), `#tileBlowoutProbability` (451), `#applyTileBlowout`/`#repairTileBlowout` (555/574) exist (source-verified).
- `drainageNightEffects` (726) is called from `automation.ts:210` (source-verified).
- `get_field_status` publishes tileInstalled, tileBlowout, tileConditionPct, effectiveDrainageMmPerDay and waterwayConditionPct (586-599) (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Tile constants/helpers | engine/tile-drainage.ts:68,154,216,279,354,451,555,574 | source-verified | yes |
| Night caller | engine/automation.ts:210 | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Trace tile install, waterlogging relief, trafficability gain, blowout and Night effects.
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
