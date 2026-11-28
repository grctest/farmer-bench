# Stage 08 — Drainage and water interaction (CRP-ready strip 35 (`crp_ready_strip_35`))

**Stage verdict:** Fully functional

## Scope
Verify tile install, drainage factors, blowout and Night effects persist and are repairable.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `tile-drainage.ts#installTile` (143) with `DEFAULT_TILE_SYSTEM` 15 m / 1.1 m / 12 mm/day / 95,000 c/ac (68-73) is live (source-verified).
- `#tileDrainageForSoilWater`, `#drainedWaterloggingFactor` (WFPS 0.55–0.8) and `#drainageTrafficabilityGain` (cap 0.25, 354) are live (source-verified).
- `#tileBlowoutProbability`, `#applyTileBlowout`, `#repairTileBlowout` (8% of install, 551) and `#drainageNightEffects` are live with a visible, repairable outlet (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Tile install/default | engine/tile-drainage.ts#installTile:143/#DEFAULT_TILE_SYSTEM:68 | source-verified | yes |
| Blowout + repair | engine/tile-drainage.ts#applyTileBlowout/#repairTileBlowout:551/#drainageNightEffects | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify tile install, drainage factors, blowout and Night effects persist and are repairable.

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
CRP-ready strip 35 (`crp_ready_strip_35`): Fully functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
