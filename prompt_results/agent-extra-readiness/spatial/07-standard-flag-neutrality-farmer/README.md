# Standard-flag-neutrality farmer audit

Lens: explicit standard flags do not change stateHash or enable realism-only physics.

**Verdict: PARTIAL** (0 High, 2 Medium, 2 Low)

Premise corrections:
- `STANDARD_SPATIAL`, `REALISM_SPATIAL` and `parseRulesetId` do not exist in this source. There is a single ruleset (`RulesetId = 'realism_v1'`) and a single `SPATIAL_DEFAULTS` (`cellM: 1, zonesEnabled: true, gridEnabled: true`).
- There is no CLI or tool flag for spatial settings; the only surface is the programmatic `RunConfigSelection.spatial` passed to `resolveRunConfig`.

What survives of the lens: `resolveSpatialConfig(undefined)` and `resolveSpatialConfig({cellM:1, zonesEnabled:true, gridEnabled:true})` return the identical object, so an explicit equal flag is hash-neutral. But `zonesEnabled`/`gridEnabled` are hashed without any consumer, so a *different* value changes stateHash while changing no physics — exactly the "different standard hashes with identical NAV" shape.

Evidence policy: source-only audit. No dispatcher probe, app run, full test suite or live model provider, per `_rerun/RULES.md`. Runtime behavior (stateHash comparison) is **not re-probed**.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: resolved ruleset/spatial flags and how to pass them |
| [stage-2-ruleset-parsing.md](stage-2-ruleset-parsing.md) | Ruleset parsing (the surviving invariant) |
| [stage-3-spatial-resolution.md](stage-3-spatial-resolution.md) | `resolveSpatialConfig` with explicit defaults |
| [stage-4-hash-neutrality.md](stage-4-hash-neutrality.md) | stateHash with and without explicit flags |
| [stage-5-physics-gating.md](stage-5-physics-gating.md) | Do flags gate rasters or zone/cell physics? |
| [stage-6-system-order.md](stage-6-system-order.md) | `CANONICAL_SYSTEM_ORDER` under flags |
| [stage-7-nav-comparability.md](stage-7-nav-comparability.md) | Equal NAV hiding hash drift |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Fixed-seed evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Method and coverage limits |

## Core reading

- `lat.md/architecture.md#Rulesets and comparability`
- `lat.md/engine-support.md#Rules and calibration`
- `lat.md/spatial-realism.md`
- `lat.md/design-decisions.md#Determinism first`, `#Comparability contracts`, `#Immutable state`
- `lat.md/simulation.md#Tick ordering`
- `src/farmbench/engine/run-config.ts`
- `src/farmbench/engine/tick.ts`
