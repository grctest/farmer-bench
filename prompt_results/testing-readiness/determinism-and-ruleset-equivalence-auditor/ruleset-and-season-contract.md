# Ruleset contract, system order, season seeds, version pins

Docs: `lat.md/architecture.md#Rulesets and comparability`,
`lat.md/scoring.md#Season orchestration`,
`lat.md/season-workflows.md#Planning`, `lat.md/public-api.md#Versioning`.
Source: `src/farmbench/engine/run-config.ts`,
`src/farmbench/engine/tick.ts`, `src/farmbench/engine/systems.ts`,
`src/farmbench/season/manager.ts`, `src/farmbench/version.ts`.

## One ruleset, one config stamp - source-verified + runtime-probed

`resolveRunConfig` (`src/farmbench/engine/run-config.ts:200`) always returns
`rulesetId: 'realism_v1'`; `RunConfigSelection` has no ruleset or compounding
switch. `SPATIAL_DEFAULTS` pins `cellM: 1, zonesEnabled: true,
gridEnabled: true` and `resolveLivestockDetail` defaults to `individual`.
Runtime probe on the loaded catalog:

- `resolved_ruleset` = `realism_v1`
- `resolved_spatial` = `{"cellM":1,"zonesEnabled":true,"gridEnabled":true}`
- `resolved_livestock` = `{"detail":"individual"}`

`lat.md/validity.md` gates fairness on the same pinned knobs (rules hash, start
state hash, prompt hash, settings/difficulty/observability/perturbation).

## Legacy records without a ruleset id - runtime-probed

The legacy-identity claim is that a record that omits `runConfig.rulesetId` runs
the same physics as a current `realism_v1` record. Probe: create seed `1`, make
a second run whose `runConfig` is the same object with the `rulesetId` key
removed (absent key, not `undefined` - canonical JSON rejects `undefined`), tick
one phase through `endPhase` on both, then delete `rulesetId` from the current
state's config before hashing:

- `legacy_vs_current_identical_after_phase` = `true`
- both clocks: `{yearIndex: 0, day: 1, phase: "afternoon", ticks: 1}`

Absent extended keys are canonically omitted, so adding the field later does not
change physics (`lat.md/design-decisions.md#Realism behind data presence`).

## System order - runtime-probed

`CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:30`) fixes sixteen slots
from `clock` through `observation`. `runTick` calls `assertSameSystemSet` when
`expected` is supplied, then `validateSystemOrder` before advancing anything.

| Probe | Result |
|---|---|
| reversed system list | throws `tick systems must follow canonical order; competitors is out of order` |
| one system removed, with `expectedSystems` | throws `tick systems must match the expected set exactly; missing [climate], extra []` |
| duplicated system | throws `duplicate tick system: climate` |

Without `expected`, a subset is accepted by design - completeness is the
caller's contract - but every production caller (`endPhase`) passes the
resolved expected list, so a silent subset cannot claim comparability.

## Season seed commitment - runtime-probed

`effectiveSeedFor('s1',1)` = `s1`; `effectiveSeedFor('s1',2)` =
`s1:replicate:2` (`src/farmbench/season/manager.ts:161`). `assertCommonSeasonSeedSet`
accepts an identical ordered set and throws
`Season attempts cannot reseed, reroll, or reorder a committed seed set.` for
`['a','b']` vs `['b','a']`. `planSeasonAttempts` expands every model over every
committed seed in a declared order (`manager.ts:121`), so a runner cannot reroll
or reorder a committed set.

## Version pins - source-verified

`src/farmbench/version.ts` holds `VERSION = '0.1.1'`,
`ENGINE_VERSION = '0.1.1'`, `SCHEMA_VERSION = 1`. `lat.md/public-api.md#Versioning`
now states `0.1.1` for both version constants, so the prior report's stale-doc
lead is resolved. `ENGINE_VERSION` is stamped into result provenance as
`engineBuildHash` and `cliRunnerIdentity`; a change invalidates replay hashes by
design, and `SCHEMA_VERSION` gates persistence migrations.

## Verdict

**Guarded.** One ruleset, one pinned spatial/detail config, exact system
set/order assertion, committed seed sets, and matching version pins.
