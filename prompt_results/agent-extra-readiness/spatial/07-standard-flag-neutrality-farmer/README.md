# Standard-flag-neutrality farmer — readiness audit index

Scope: one narrow systems lens — **do explicit standard flags change `stateHash` or enable realism-only physics?** Verdict: **PARTIAL**. Passing the canonical `STANDARD_SPATIAL` defaults explicitly is hash-neutral, but an explicit non-default `cellM` under `standard` changes `stateHash` while physics and NAV stay identical — equal NAV hides hash drift. The flag is only partly agent-observable through the public surface.

## Probe setup (all probes actually run)

Environment: `PATH=/workspace/.bun/bin:$PATH`, `FARMBENCH_DATA_DIR=/tmp/opencode/probe-b21`, Bun 1.4.5, cwd `/workspace/farmer-bench`. No live model provider. `[SOURCE]` = direct file/symbol read; `[PROBE]` = executed command/output.

| Probe | Command | Observed |
|---|---|---|
| Seed smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, day 2 / morning / tick 4, `stateHash e4f7b0d0…` |
| Three-run hash | inline bun: `createRun({seed:'1'})` × implicit / explicit `STANDARD_SPATIAL` / explicit `{cellM:1,zones:true,grid:true}` under `standard` | hashes `09ca647b…`, `09ca647b…`, `b43dbf82…`; first two equal, third differs |
| NAV | `scoreFarmRun(s,s).terminal.total` on each opening state | `35181000` on all three (equal despite hash drift) |
| Four-phase advance | `endPhase` × 4 per run | implicit/explicit both `76e98f0c…`; cell1 `9723033f…` |
| Ruleset rejection | `parseRulesetId('standardish')` | `RangeError: --ruleset must be one of standard, realism_v1.` |
| Resolve | `resolveSpatialConfig('standard', STANDARD_SPATIAL)` vs `resolveSpatialConfig('standard',{cellM:1,zonesEnabled:true,gridEnabled:true})` | `{cellM:10,zonesEnabled:false,gridEnabled:false}` vs `{cellM:1,zonesEnabled:false,gridEnabled:false}` |
| Physics gate | `gridTickEnabled(state)` on all three | `false` for each; `zones:null`, `gridRef:null` |
| System order | `CANONICAL_SYSTEM_ORDER` and `standardSystemNames()` | 16 named slots; 8 physics systems (`climate,scheduler,agronomy,aquaculture,machinery,labor,markets,finance`) |

## Stage documents

1. [Orientation](01-orientation.md) — what a seed-1 agent sees and can pass.
2. [Ruleset parsing](02-ruleset-parsing.md) — `parseRulesetId` fail-closed behavior and callers.
3. [Spatial resolution](03-spatial-resolution.md) — `resolveSpatialConfig` under explicit flags.
4. [Hash neutrality](04-hash-neutrality.md) — measured hashes for implicit vs explicit flags.
5. [Physics gating](05-physics-gating.md) — no raster allocation or zone/cell physics under standard.
6. [System order](06-system-order.md) — canonical order unchanged; no realism system appended.
7. [NAV comparability](07-nav-comparability.md) — equal NAV with drifting hash.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what a seeded year actually proves.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — explicit standard `cellM:1` changes `stateHash` (`b43dbf82…` vs `09ca647b…`) with identical NAV; `isCanonicalStandardConfig` refuses the stamp only for `cellM:10` (`run-config.ts:328`, `facade.ts:101-105,158-163`; probe).
2. **Medium** — the public CLI exposes only `--cellM`, not `--zonesEnabled`/`--gridEnabled`; the full `STANDARD_SPATIAL` object is programmatic-only (`cli/commands/run.ts:66-69,268-270`).
3. **Medium** — `enforceLOD`/`lodBriefingWarning` (named in the neutrality-adjacent LOD docs) have no live caller; the warning that does reach notices uses `entry.lodWarning` directly (`grid-tick.ts:836-848`), not the published helper.

## Documentation grounding

Read: all non-test `lat.md/*.md` docs plus root `README.md`. Anchors: `lat.md/architecture.md#Rulesets and comparability:25-30`, `lat.md/engine-support.md#Rules and calibration:51-57`, `lat.md/spatial-realism.md:3-5`, `lat.md/design-decisions.md#Realism behind data presence:43-49`, `lat.md/simulation.md#Tick ordering:17-23`, `lat.md/crops.md#Crop development:17-21`.
