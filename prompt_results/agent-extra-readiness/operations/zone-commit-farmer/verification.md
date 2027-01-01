# Verification

Audit date: 2026-12-29. Current tree re-verified against `src/`, `lat.md/`,
`tests/` and the committed reference artifact. Two fixed-seed (`--seed 1`)
probes were executed; full 365-day live runs were not.

## Evidence classes

| Class | Where used |
|---|---|
| `source-verified` | Live-caller chains and symbol behaviour across `src/farmbench/` |
| `runtime-probed` | `probes/probe-zone-commit-engine.seed1.{ts,out}` and `probes/probe-zone-commit-live.seed1.{ts,out}` |
| `test-verified` | `tests/unit/engine/work-orders-zones.test.ts`, `tests/unit/engine/enh-slice-19b.test.ts`, `tests/unit/parallel-rollup-cache.test.ts`, `tests/unit/engine/p1-spatial-realism.test.ts` |
| `docs-verified` | `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/engine-support.md#Zone commits and spatial health`, `lat.md/scheduler.md#Coverage and zones` |
| `reference-artifact` | `docs/reference/scripted-year-baseline.json` (`ruleset: "standard"`, no zone fields — context only) |

## Probe commands

```sh
bun prompt_results/agent-extra-readiness/operations/zone-commit-farmer/probes/probe-zone-commit-engine.seed1.ts
bun prompt_results/agent-extra-readiness/operations/zone-commit-farmer/probes/probe-zone-commit-live.seed1.ts
```

### probe-zone-commit-engine.seed1 (seed 1, engine state)

- `zoneFactor(0.9, 0.5) ** 2 = 0.8999999999999999` (legacy `0.9`);
  `zoneFactor(0.7, 0.25) ** 4 = 0.7000000000000001` (legacy `0.7`).
- Partial zone (Z-02 at 0%) refused: `TypeError: cannot commit incomplete zone Z-02`.
- First commit (`till`, Z-01 of 2×20 ac): `committed: true`, event
  `ZONE_COMPLETE`, `committedZones: ["Z-01"]`, `weedSeedbank 0.142302…`
  (`0.15 * 0.9^0.5`), `phosphorusStratification 0.167332…` (`0.2 * 0.7^0.5`).
- Replay of the same zone: `committed: false`, `event: null`,
  `stateSameReference: true`, `orderSameReference: true`;
  `commitZone` returns the identical order reference.
- After both zones: `weedSeedbank 0.135` (`0.15 * 0.9`),
  `phosphorusStratification 0.14` (`0.2 * 0.7`).
- Lime-incorporated `till`: pH `6.5 → 6.532 → 6.56` (`0.8` step), lime status
  only flips on the final zone.
- `stone_pick`: `stoneLoad` stays `2` after Z-01 and drops to `1` only on the
  final zone.
- Headland case (30 of 40 acres zoned): committing both zones still composes to
  the legacy whole-field factor (documented normalisation).

### probe-zone-commit-live.seed1 (seed 1, dispatcher, days 5–5)

- Orientation: `get_observation` exposes `zones` (`Z-01`, `Z-02`, 50/50),
  `weedRisk.seedbank: 0.15`, `ph: 6.5`, `stoneLoad: 2`; it does **not** expose
  `residueKgHa`, `phosphorusStratification`, or a field multiplier.
- Booked `till` zone-scoped `["Z-01","Z-02"]` with `start_work_order`;
  `activate_work_order` bound the repaired row-crop tractor + chisel plow.
- Tick 17: `zoneProgress {Z-01:100, Z-02:57.01}`, `committedZones ["Z-01"]`,
  observation `weedSeedbank 0.18275` (`0.19 * 0.9^0.5 + 0.0025` drift),
  `phosphorusStratification 0.16733` (`0.2 * 0.7^0.5`).
- Tick 18: status `complete`, `zoneProgress {Z-01:100, Z-02:100}`,
  `committedZones ["Z-01","Z-02"]`, observation `weedSeedbank 0.17587`
  (`0.18275 * 0.9^0.5 + 0.0025`), `phosphorusStratification 0.14`.
- Notices: `WO-001 zone Z-01 complete`, `WO-001 zone Z-02 complete`.
- Retry after completion: `committed: false`, `event: null`,
  `stateSameReference: true`, `orderSameReference: true`.

## Prompt-cited anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor` | yes | yes | yes | 11 |
| `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | n/a | yes | — |

Additional inspected symbols/files:

- `src/farmbench/engine/scheduler/zone-commit.ts#applyProportionalFieldEffect`
- `src/farmbench/engine/scheduler/index.ts#runScheduler` (commit call site
  ~1162–1197), `#createSchedulerSystem`
- `src/farmbench/engine/scheduler/work-orders.ts#commitZone`, `#isZoneComplete`,
  `#newlyCompletedZones`, `#advanceWorkOrder`
- `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`
- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`,
  `#queueZoneCommitDelta`
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits`
- `src/farmbench/engine/realism/zone-observation.ts#zoneWorkOrderSlice`
- `src/farmbench/engine/yield.ts#soilMemoryYieldFactor`
- `src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest`
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json`

## Live-caller chains (doc-named helpers)

| Helper | Live caller(s) |
|---|---|
| `zone-commit.ts#zoneFactor` | `zone-commit.ts#applyProportionalFieldEffect` → `#applyZoneCompletion` → `scheduler/index.ts#runScheduler` |
| `zone-commit.ts#applyZoneCompletion` | `scheduler/index.ts#runScheduler` (~1162) |
| `zone-commit.ts#isZoneCommittableOp` | `scheduler/index.ts` (~2609 and `runScheduler` skip branch) |
| `work-orders.ts#commitZone` | `zone-commit.ts#applyZoneCompletion`, `scheduler/index.ts#runScheduler` (~1169) |
| `work-orders.ts#isZoneComplete` | `zone-commit.ts#applyZoneCompletion`, `work-orders.ts#newlyCompletedZones` |
| `crop-zone-commit.ts#applyZoneDECommit` | `scheduler/index.ts#runScheduler` (~1182, ~2678) |
| `spatial/grid-tick.ts#applyGridTickToState` | `engine/agronomy.ts` (~2467) |
| `spatial/parallel/rollup-cache.ts#notifyZoneCommits` | `scheduler/index.ts#runScheduler` (~1197) |
| `spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER` | `spatial-nutrients-spray-health.ts` kernels |
| `spatial-nutrients-spray-health.ts#coverageCappedRate` | same file (3 live callers) |
| `security/safety-system.ts#safetyIncidentRate` | `labor-system.ts` (2 callers) |
| `security/safety-system.ts#roadClosureDecision` | documented non-decision, `validity/authority-map.ts` (no state caller) |

All doc-named helpers are either live or explicitly documented as a
non-decision; no dead helper was found in this lens.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/scheduler.md#Coverage encoding and zone commits` | yes |
| `lat.md/scheduler.md#Coverage and zones` | yes |
| `lat.md/engine-support.md#Zone commits and spatial health` | yes |

## Limitations

- **No live 365-day dispatcher run.** A simulated day costs roughly 5–6 s
  (the live probe's 20-ish `end_phase` calls took ~33 s), so 365 days would
  take tens of minutes per run. Year-scale evidence relies on short fixed-seed
  `--seed 1` probes, source/test verification, and the committed reference
  artifact.
- **Reference artifact is legacy.** `docs/reference/scripted-year-baseline.json`
  is `ruleset: "standard"` with no `zones`, `zoneProgress` or `committedZones`,
  so it is context, not proof of zone composition.
- **Winter repair/lay-up steps.** The starting row-crop tractor (condition 55)
  breaks down mid-order on day 1 under seed 1; the probes repair it, wait for
  the repair tick, un-lay tractor and chisel plow, and book when the work
  window is open. The zone-commit mechanics themselves are unaffected.

## Summary

- Prompt anchors checked: 4; missing: 0; zero-caller doc helpers: 0.
- Dispatcher probes executed: 2; scenarios: engine composition/idempotency +
  live two-zone commit.
- Findings recorded: 3 (1 medium, 2 low) plus 1 informational seam.
- Verdict: pass with minor observability defects.

## Post-fix verification (2026-12-31)

Commands run against the fixed tree (narrow checks only):

```sh
bun test tests/unit/engine/work-orders-zones.test.ts
bun test tests/unit/w3-read-tools.test.ts -t "get_field_status"
bun test tests/unit/engine/enh-slice-19b.test.ts
bun prompt_results/agent-extra-readiness/operations/zone-commit-farmer/probes/probe-zone-commit-engine.seed1.ts
bun prompt_results/agent-extra-readiness/operations/zone-commit-farmer/probes/probe-zone-commit-live.seed1.ts
bun prompt_results/agent-extra-readiness/operations/zone-commit-farmer/probes/probe-zone-commit-observe.seed1.ts
bunx biome check src/farmbench/engine/observe.ts src/farmbench/engine/observe-views.ts src/farmbench/engine/realism/zone-observation.ts src/farmbench/engine/scheduler/index.ts src/farmbench/tools/registry/observability.ts tests/unit/engine/work-orders-zones.test.ts
lat check
```

Results:

- `tests/unit/engine/work-orders-zones.test.ts`: **27 pass, 0 fail** (includes
  the three new observation/commit regression tests).
- `tests/unit/w3-read-tools.test.ts -t "get_field_status"`: **1 pass, 0 fail**.
- `tests/unit/engine/enh-slice-19b.test.ts`: **9 pass, 1 fail** — the
  pre-existing `mask fallback reasons > an unsupported cellM` test trips
  `assertCoverageInvariants` on `cellM: 2` in `work-orders.ts`; unrelated to
  this report's findings and untouched by these changes.
- `probe-zone-commit-engine.seed1.ts`: partial refusal, idempotent replay,
  exact composition, lime pH and final-zone `stone_pick` all match the audit.
- `probe-zone-commit-live.seed1.ts`: two zones commit once, `weedSeedbank`
  composes to `0.17587`, `phosphorusStratification` to `0.14`, notices are
  `WO-001 zone Z-01 complete` / `Z-02 complete`; the orientation block now
  reports `residueKgHaPresent: true` and
  `phosphorusStratificationPresent: true`.
- `probe-zone-commit-observe.seed1.ts`: field readout
  `residueKgHa: 707.11`, `phosphorusStratification: 0.16733…`,
  `soilMemoryMultiplier: 0.9254`; work order
  `committedZones: ["Z-01"]`.
- `bunx biome check`: no errors on the changed lines (pre-existing repo
  warnings remain in the large observation files).
- `lat check`: no new broken links from the edited `lat.md` sections; the repo
  still reports 301 pre-existing errors elsewhere.
