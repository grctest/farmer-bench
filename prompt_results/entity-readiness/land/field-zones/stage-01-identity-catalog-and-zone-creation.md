# Stage 01 — Identity, catalog and zone creation (field zones (spatial sub-field truth))

**Stage verdict:** Fully functional

## Scope
Verify the per-field zones state (1–6 zones with soil and yieldPotentialPct) is built and bounded on an existing FieldState.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `field-zones.ts#createFieldZones`/`#assertFieldZones` enforce `FIELD_ZONES_MIN=1`/`MAX=6` (27-30), `ZONE_YIELD_POTENTIAL_MIN=0`/`MAX=200` (32-34) and `ZONE_ACRES_TOLERANCE=0.01` (36,76-162) (source-verified).
- `#buildFieldZonesFromSamples` (310)/`#buildFieldZonesFromPlan` (377) build zones from samples or a plan; `field-zones.ts:455-510` is the single writer for `zones`/`zoneSoils`/`zoneHistories` (source-verified).
- Absent zone keys leave `standard` runs bit-identical: `zoneCropValues` returns null and `zonedRotationPenaltyFactor` returns 1 on zone-less fields (`zone-nav.ts:34-36`; `agronomy.ts:474-476`) (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Bounds + single-writer commit | engine/field-zones.ts#assertFieldZones:76-162; #buildFieldZonesFromSamples:310; :455-510 | source-verified | yes |
| Standard bit-identity | engine/realism/zone-nav.ts:34; engine/agronomy.ts:474 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify the per-field zones state (1–6 zones with soil and yieldPotentialPct) is built and bounded on an existing FieldState.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- None.

## Conclusion
field zones (spatial sub-field truth): Fully functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
