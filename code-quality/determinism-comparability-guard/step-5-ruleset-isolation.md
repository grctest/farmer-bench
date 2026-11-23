# Step 5 — Ruleset isolation

Verify a `standard` run remains bit-identical with or without realism code present, and that realism draws use their own gated streams.

## Intent from the docs

`lat.md/design-decisions.md#Realism behind data presence` and the root `README.md` state that standard runs never allocate realism structures, so standard hashes stay legacy-identical; `realism_v1` is opt-in via `--ruleset`. `lat.md/design-decisions.md#Comparability contracts` requires the same system set for comparable runs.

## What the source gates

- `src/farmbench/engine/run-config.ts:47-58` defines `STANDARD_SPATIAL` (`cellM 10, zonesEnabled false, gridEnabled false`) and `REALISM_SPATIAL` (`cellM 1, both enabled`). `parseRulesetId` (`:68-73`) fails closed on unknown values. `resolveSpatialConfig` (`:100-117`) forces zones/grid off for `standard` even if a `cellM` override is supplied.
- `gridTickEnabled` (`src/farmbench/engine/spatial/grid-tick.ts:217-223`) returns `false` whenever `runConfig.rulesetId === 'standard'`, and otherwise requires both `gridRef` and `zones` on a field. `applyGridTickToState` (`:673-679`) no-ops when the gate is false, before touching any seeded raster. `agronomy.ts:60` imports it into the standard agronomy system, so realism math is present in the binary but inert for standard.
- `catalogSystemOptions` (`systems.ts:68-111`) forwards `supplyShocks` only for `realism_v1`; standard keeps its comparability-frozen domain systems while still receiving scored physics (equipment, climate catalog, ecosystem programs).
- `resolveLivestockDetail` (`run-config.ts:121-136`) defaults to `herd` for standard and `cohort` for realism, with honored overrides; detail-tick draws use the dedicated `herd.individual`/`pen.health` streams.

## Empirical check

A read-only probe called `createRun` three ways at seed `1` and advanced 8 ticks each:

| Run | Opening canonical hash | Fields with zones | Fields with gridRef | `rulesetId` | spatial |
|---|---|---|---|---|---|
| `createRun({seed:'1'})` | `7db2a7b9…73e9a` | 0 | 0 | absent (`runConfig` not on state) | absent |
| `createRun({seed:'1', rulesetId:'standard'})` | `98ddd355…7260` | 0 | 0 | `standard` | `{cellM:10, zonesEnabled:false, gridEnabled:false}` |
| `createRun({seed:'1', rulesetId:'realism_v1'})` | `d9427605…ed12f` | 1 | 1 | `realism_v1` | `{cellM:1, zonesEnabled:true, gridEnabled:true}` |

- **Realism gating works:** standard runs (both spellings) allocate **no** zones and **no** gridRef, and the grid tick self-gates; realism allocates both and produces a different hash. So "realism code present but inert for standard" holds.
- **But the two standard spellings are not bit-identical.** Diffing the two opening states showed exactly three added keys on the explicit path: `climate` (`enabledExtremePack` with 8 calibrated extremes), `competitors` (a full seeded NPC arena), and `runConfig` (`rulesetId`, `spatial`, `livestock`, `difficulty`, `observability`, `profileIds`, `enabledExtremePack`, `shockFrequencyMultiplier`, forecast/noise fields). All 8 ticks also had different hashes. This is caused by `facade.createRun`'s `explicitConfig` branch (`facade.ts:92-100,105-141`) applying `run-config.ts#applyRunConfigToState` (`:295-358`), which writes `runConfig` and the extreme pack, and by `facade.ts:142-153` seeding the competitor arena whenever `explicitConfig` is true.

## CLI confirmation

`bun run farmbench run --driver scripted_farm_year --seed 1` produced final hash `ce216cfd…4a29`; adding `--ruleset standard` produced `2e55488d…0d319` — the same physical ruleset, two different canonical outputs. The golden no-op test and the published reference-year baseline both use the default (implicit) path, so a reviewer who adds `--ruleset standard` cannot reproduce them. `src/farmbench/cli/commands/run.ts:176-183` parses `--ruleset` and `:199,222` forward `rulesetId` to the drivers, which is what triggers `explicitConfig`.

## Conclusion

**Ruleset isolation: PASS for realism gating, FAIL for standard-run identity uniqueness (F-01).** Realism structures and streams are correctly gated off in standard runs, but "standard" has two canonical identities depending on whether `rulesetId` was supplied explicitly, and only one is golden-pinned.
