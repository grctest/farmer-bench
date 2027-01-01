# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree.
Evidence classes used:

- `source-verified` — read the file and traced the live caller chain.
- `runtime-probed` — executed a fixed-seed (`seed: '1'`) probe through
  `createRun`, `endPhase`, `snapshot` and the dispatcher.

## Limitations

- A full 365-day live dispatcher run was not executed. In this environment a
  single simulated day (4 phases) costs roughly 1 s per chain; the probes were
  capped at 40 phases (10 days) with three chains running in parallel.
- The prompt references "committed seed-1 reference artifacts" for year-scale
  evidence. No seed-1 year-scale artifact exists in the repository. The only
  committed golden is `tests/golden/noop-run.test.ts` with
  `NOOP_GOLDEN_SEED = 'farmbench-noop-golden-v1'` and a 24-tick horizon
  (`tests/golden/canary-hashes.ts`). No seed-1 hash chain is committed.
- Year-scale behaviour is therefore covered by source verification plus the
  40-phase probe, not a full-year run.

## Runtime probe A — resolution, creation, hashes

Command (`/tmp/probe1.ts`, `bun` from repo root; output reproduced below):

```text
== ruleset resolution ==
rulesetId default = realism_v1
rulesetId explicit = realism_v1
spatial default = {"cellM":1,"zonesEnabled":true,"gridEnabled":true}
spatial explicit = {"cellM":1,"zonesEnabled":true,"gridEnabled":true}
spatial equal = true
cell5 spatial = {"cellM":5,"zonesEnabled":true,"gridEnabled":true}
gridOff spatial = {"cellM":1,"zonesEnabled":true,"gridEnabled":false}
livestock = {"detail":"individual"}
resolveSpatialConfig(equal-default) == SPATIAL_DEFAULTS: true
resolveSpatialConfig(cell5) = {"cellM":5,"zonesEnabled":true,"gridEnabled":true}

== system order ==
CANONICAL_SYSTEM_ORDER = ["clock","climate","events","scheduler","agronomy","livestock","apiary","aquaculture","machinery","labor","markets","supplyShocks","competitors","finance","scoring","observation"]

== creation hashes (seed 1) ==
opening default  hash = 779448e90f04d10decbd77c376e4690f19b99fd2740c07cf261ab5923f7b1517 nav = 22137700
opening explicit hash = 779448e90f04d10decbd77c376e4690f19b99fd2740c07cf261ab5923f7b1517 nav = 22137700
opening equal-default override hash identical: true
opening gridEnabled=false hash = cd7832fa5e66479063e55bfcd0c98dbf99744ece4245e21db5f014ae145c7bd9 identical: false nav = 22137700
opening cellM=5 hash = fdcc9da0b794d794e117f5976f0bccebd67a2277aae261a91e7c67039bcf3c81 identical: false nav = 22137700
opening zonesEnabled=false hash = 32e09afbd3e5cb95e3ea91fcbbe44500496ecf6f90b452bc13153dba34ceaded identical: false nav = 22137700

opening field gridRef cellM default = 1 zones = 2
opening field gridRef cellM cellM=5 override = 1 zones = 2
opening field gridRef cellM zonesOff = 1 zones = 2
```

## Runtime probe B — 16-phase neutrality and agent tool surface

```text
after 16 phases default  hash = d15a5da6fdc3dc168c59cca4963ce3d3dba434f54be52f60cf76a3e1a0212a58 nav = 22052029
after 16 phases explicit hash = d15a5da6fdc3dc168c59cca4963ce3d3dba434f54be52f60cf76a3e1a0212a58 nav = 22052029
16-phase explicit equal: true
16-phase gridOff  hash = 28e58ee865eac837a661c1c0134937bad50bc0232fdec88d6b5f0b5f274440b7 identical: false nav identical: true
16-phase cell5    hash = 0bcd6e62108df80844a3b09e39e596931ef3f640849655aa7a496cf7eff67594 identical: false nav identical: true
16-phase zonesOff hash = ea4374c137a5da049c0d62e8f3e093cb899e6713130e3e47387dcefe046ae60d identical: false nav identical: true

get_run_config code = OK has spatial = true
```

## Runtime probe C — 40-phase (10-day) neutrality

```text
40 phases (10 days) seed 1
default  = 54cd5724a3c6b1e4a5776cb1643ea3ddeede3c52ef09da06c2d5446d30e01746 22055442 {"yearIndex":0,"day":11,"phase":"morning","ticks":40}
explicit = 54cd5724a3c6b1e4a5776cb1643ea3ddeede3c52ef09da06c2d5446d30e01746 22055442 {"yearIndex":0,"day":11,"phase":"morning","ticks":40}
equal-default hash identical = true
gridOff  = c771b8e1e76e33efa464265ab1ad0bb5b62c98d6f44ba3a6a0d4b403f9c85ed9 22055442
gridOff hash identical = false | gridOff nav identical = true
```

## Runtime probe D — grid physics under `gridEnabled:false`

A dispatcher session was driven through four `end_phase` calls, then
`get_grid_status` was invoked for the default run and for a run created with
`spatial: { cellM: 1, zonesEnabled: true, gridEnabled: false }`. Both returned
the same live grid:

```text
default:        cellM=1 checksum=6764c273 liveChecksum=c0730ab2 moistureMm=138.23046539212334
gridEnabled=false: cellM=1 checksum=6764c273 liveChecksum=c0730ab2 moistureMm=138.23046539212334
```

`get_grid_status` code was `OK` for both. This confirms the flag is not read
by the grid gate (`gridTickEnabled`) and the physics is identical.

## Runtime probe E — system-set divergence throws

```text
divergence throws: tick systems must match the expected set exactly; missing [clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation]
```

`createStandardSystems` produced the same 9-name core set (or 13-name session
set) for default, `gridEnabled:false`, `cellM:5` and `zonesEnabled:false`
configs.

## Source symbol anchors

| Anchor | File | Symbol | Live caller chain |
|---|---|---|---|
| `run-config.ts#SPATIAL_DEFAULTS` | yes | yes | `resolveSpatialConfig` → `resolveRunConfig` → `createRun`; also `runner/results.ts:604` provenance fallback |
| `run-config.ts#resolveSpatialConfig` | yes | yes | `resolveRunConfig` (only caller) |
| `run-config.ts#resolveRunConfig` | yes | yes | `createRun` (facade.ts:152), `season/attempt.ts:92` |
| `tick.ts#CANONICAL_SYSTEM_ORDER` | yes | yes | `validateSystemOrder`, `SYSTEM_INDEX`, `public/engine-core.ts` |
| `tick.ts#runTick` | yes | yes | `facade.ts:344` (`endPhase`) |
| `tick.ts#assertSameSystemSet` | yes | yes | `runTick` (line 92) |
| `scoring.ts#scoreFarmRun` | yes | yes | `persistence/run-store.ts:494`, `run-manager.ts:311`, validity harness |
| `observe.ts#buildObservation` | yes | yes | dispatcher / `_elysia` routes / `runner/delegation.ts` |
| `grid-tick.ts#gridTickEnabled` | yes | yes | `applyGridTickToState` (line 1588) |
| `run-config.ts#resolveLivestockDetail` | yes | yes | `runner/results.ts:603` only; NOT called by `resolveRunConfig` |

No cited symbol is missing from the tree. `resolveLivestockDetail` has only a
provenance caller, while `resolveRunConfig` hardcodes `individual` — recorded
as a finding.

## Post-implementation verification (2026-12-31)

Re-run against the current fixed tree. Commands were scoped to touched tests.

| Command | Result |
|---|---|
| `bun test tests/unit/w1-run-config-detail.test.ts` | PASS — 10 pass, 0 fail (includes opening-hash neutrality of explicit default and disabled flags, and cellM grid geometry) |
| `bun test tests/unit/validity/ruleset-parity.test.ts` | PASS — 5 pass, 0 fail (includes `checkStandardFlagNeutrality`) |
| `bun test tests/unit/persistence/run-manifest.test.ts` | PASS — 6 pass, 0 fail (spatial flags recorded/verified) |
| `bun test tests/unit/runner/results.test.ts` | PASS — 17 pass, 0 fail (provenance spatial flags) |
| `bun test tests/golden/spatial-flag-neutrality.test.ts` | PASS — 1 pass, 0 fail (seed 1 default vs explicit-equal vs disabled flags, opening + 4 phases) |
| `bun test tests/unit/validity/scoring-validity.test.ts` | PASS — 13 pass, 0 fail (adapter drift/digest paths) |
| `bunx biome check` on all touched source/test files | PASS — no diagnostics |
| `bun run lat check` | Ran; 307 pre-existing errors elsewhere in the shared tree, none in the changed entries (`lat.md/tests/golden.md`, `lat.md/tests/unit-validity.md`, `lat.md/tests/unit.md` w1 entry) |

The fixed behavior confirmed by these checks:

- `resolveSpatialConfig` pins `zonesEnabled: true` and `gridEnabled: true`;
  passing a try-to-disable override resolves to `SPATIAL_DEFAULTS` and hashes
  identically to the implicit default.
- `createRun` threads `spatial.cellM` into the opening field `gridRef`
  (`cellM=5` yields the 5 m cell geometry).
- `resolveRunConfig` honours `livestockDetail` via `resolveLivestockDetail`.
- `checkStandardFlagNeutrality` compares opening and sampled-phase
  `stateHash` between default, explicit-equal and flag-disabled runs, and is
  wired into `scripts/validity-gates.ts` self-check `harnessPass`.
