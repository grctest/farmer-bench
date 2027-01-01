# Verification

Re-derived on 2026-12-29 for
`prompts/extra-prompts/spatial/02-partial-coverage-application-farmer.md` against the current
`src/` and `lat.md/` tree. Evidence combines `source-verified` reads, `doc-verified` docs and
`runtime-probed` fixed-seed `--seed 1` probes in `probes/`.

## Method

- Read the required docs: `README.md`; `lat.md/spatial-internals.md#Cell nutrient and spray health`;
  `lat.md/weather.md#Field weather`; `lat.md/scheduler.md#Coverage and zones`; `lat.md/simulation.md`;
  `lat.md/tool-catalog.md`. (Also read the non-test `lat.md` files listed by the prompt.)
- Traced every helper named by the prompt to its definition and live callers with `rg` over
  `src/farmbench/`.
- Ran seven fixed-seed `--seed 1` probes via `bun` (pure kernels + the public dispatcher). Short
  dispatcher windows (days 119–130) were used; the full 365-day year was not re-run in this
  environment (see Limitations).

## Probes executed

| Probe | Command | Key result |
|---|---|---|
| 1 Orientation | `bun .../probes/probe-01-orientation.seed1.ts` | Zones/acres visible; setbacks via `get_field_status.driftGeometry` + `get_drift_risk.waterSetback`; `include_zones` → `VALIDATION_ERROR`; no coverage mask/raster exposed |
| 2 Coverage truth | `bun .../probes/probe-02-coverage-truth.seed1.ts` | Half-field mask 81,000/161,800 cells (0.5006); live Z-01 pass logs `workedFraction: 1`; `zoneProgress` 0→100 |
| 3 Local deposit | `bun .../probes/probe-03-local-nutrient-deposit.seed1.ts` | 2× rate on Z-01 only: 95 → 319.17, Z-02 95; `workedFraction: 0.5` caps 200→100 lb/ac |
| 4 Manure/buffers | `bun .../probes/probe-04-manure-and-buffers.seed1.ts` | Zone kernel local + capped; setback breach reduces efficacy to 0.35 (no block); `bufferMaskBlocked(20,30)=true`; live `apply_manure` ΔfieldN 0.74, ΔZ-01/Z-02 0 |
| 5 Spray/pests | `bun .../probes/probe-05-spray-damage-and-pests.seed1.ts` | 2× spray damage 0.2 on Z-01 only; zone cap 0.7 vs kernel cap 0.5; spillover Z-01→Z-02 0.05→0.05135 pest, 0.05→0.0989 disease |
| 6 Weather | `bun .../probes/probe-06-weather-coupling.seed1.ts` | Active hail swath per-cell 0.038→0.143 at mid-field; wind 10 m/s drift loss 0.583; `applySprayToZones` log differs only when caller passes `windMs` |
| 8 Year evidence | `bun .../probes/probe-08-evidence-settlement.seed1.ts` | Committed 365-day seed-1 artifact: profit −23,045,970¢, 0 harvested lots, no partial-coverage signal |

Each probe writes its captured stdout to the sibling `.out` file.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench` | Live caller |
|---|---|---|---|---|---|
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones` | yes | yes | yes | 3 | `crop-zone-commit.ts:1865` (zone commit) |
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyManureToZones` | yes | yes | yes | 5 | `crop-zone-commit.ts:231` (only via `manure_soil`, no producer) |
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#bufferMaskBlocked` | yes | yes | yes | 1 | **none** (declaration only; test-only) |
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#sprayDamageForDeposit` | yes | yes | yes | 4 | `spatial-nutrients-spray-health.ts:749`; `crop-operations.ts:1222` |
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#spreadPestZoneToZone` | yes | yes | yes | 5 | `crop-zone-commit.ts:2214/2223` via `applySpilloverProducer` |
| `src/farmbench/engine/spatial/coverage.ts#workedFraction` | yes | yes | yes | 41 | `scheduler/work-orders.ts:1308` mask-acres cross-check |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 | `tools/registry/observe.ts:350`, runner |
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#coverageCappedRate` | yes | yes | yes | 4 | called by the three zone kernels (inert live) |
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#applySprayToZones` | yes | yes | yes | 3 | `crop-zone-commit.ts:1897` (zone commit) |

## Source files cited

- `src/farmbench/engine/spatial-nutrients-spray-health.ts` — present
- `src/farmbench/engine/spatial/coverage.ts` — present
- `src/farmbench/engine/spatial/weather-field.ts` — present
- `src/farmbench/engine/spatial/grid-tick.ts` — present
- `src/farmbench/engine/spatial/kernels.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/scheduler/work-orders.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/scheduler/zone-commit.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/manure.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/spatial-internals.md#Cell nutrient and spray health` | yes |
| `lat.md/weather.md#Field weather` | yes |
| `lat.md/scheduler.md#Coverage and zones` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/tool-catalog.md` | yes |

## Limitations

- **No full 365-day live dispatcher year was executed.** The environment runs ~10 s+ per simulated
  day, so a full dispatcher year is impractical here. Short fixed-seed `--seed 1` dispatcher windows
  (days 119–130), pure-kernel probes, and the committed 365-day
  `docs/reference/scripted-year-baseline.json` (seed 1) are used as year-scale evidence instead.
  The committed baseline is a scripted driver, not the partial-coverage farmer, so it carries no
  simulation proof that partial applications occurred; it only establishes the season endpoint.
- **Probe 4 synthesizes a herd** (`{id, speciesId, head, manureKg}`) because the seed-1 farm has no
  livestock, and calls the `apply_manure` tool handler directly to avoid NAV materialisation on the
  partial herd. This matches the live handler's soil write path.
- **The live `apply_spray` zone commit was not exercised end-to-end through a dispatcher** (spray
  needs certifications and a sprayer); its path is proven by source tracing to `applyZoneDECommit`
  plus the pure-kernel probes 5/6.
- Full-day timings were not re-run across seeds; only seed 1 was probed, matching the prompt.


## Post-implementation verification (2026-12-31)

The findings above were the pre-fix audit. All 13 are now implemented; this section records the
narrow post-fix checks run against the current tree.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/partial-coverage-settlement.test.ts` | **11 pass / 0 fail**, 44 expect() calls (5.3 s) |
| `bun test tests/unit/engine/spatial-nutrients-spray-health.test.ts tests/unit/engine/p1-spatial-realism.test.ts` | **34 pass / 0 fail**, 17,882 expect() calls (6.6 s) |
| `bunx biome check src/farmbench/engine/crop-zone-commit.ts src/farmbench/tools/registry/manure.ts src/farmbench/engine/spatial-nutrients-spray-health.ts src/farmbench/tools/registry/observability.ts` | **0 errors**, 14 lint warnings (unused imports / shadow; no format errors) |
| `bunx biome check src/farmbench/engine/spatial/grid-tick.ts` | **0 errors**, 0 warnings |
| `bunx biome check tests/unit/engine/partial-coverage-settlement.test.ts` | **0 errors**, 0 warnings |
| `bun prompt_results/.../probes/probe-01..06.seed1.ts` | all **exit 0**; `.out` files refreshed |
| `lat check` | 302 repo-wide errors (pre-existing, outside this report); `lat check md -- lat.md` filtered for `spatial-internals` returned no errors |

### Refreshed probe signals

- **Probe 1 (orientation):** `includeZonesFlagAccepted: "OK"`, `camelFieldIdAccepted: "OK"`,
  `includeZonesFalseOmitsZones: true`; zone rows expose `burn`, `sprayDamage`, `applicationLog`;
  `get_work_orders` row keys include `coverageRuns` / `workedFraction`.
- **Probe 2 (coverage truth):** live zone-scoped `fertilise_field` books `WO-002` (`cellM: 1`),
  completes with `committedZones: ["Z-01"]`, settles `zoneN` `Z-01: 260.2 / Z-02: 95`, and
  `get_work_orders` publishes `workedFraction: 1`, `coverageRuns: 1`, `mapState: "full"`.
  (The probe now uses `seed_units: 800000` and auto-bound operator because the current supplier
  partial-fill cap is 844,200 seeds and `fertilise_field`'s schema no longer accepts a bare
  `operator` arm; these are probe-fixture changes, not engine behavior changes.)
- **Probe 4 (manure/buffers):** `zoneScopedApplyManure` → `OK` with `z1DeltaN: 1.48`,
  `z2DeltaN: 0`, `fieldDeltaN: 0.74`, `hasLog: true`; `unknownZoneApplyManure` → `UNKNOWN_ZONE`.
- **Probe 5 (spray):** `kernelCap.damage: 0.7` matches `zoneSprayDamageCap: 0.7`; spillover remains
  capped and seeded.
- **Probe 6 (weather):** unchanged; `applySprayToZones` still prices wind when supplied, and the
  live zone commit now supplies it (asserted in the test suite).

### Comparability and limitations

- No golden/reference artifact was regenerated. `docs/reference/scripted-year-baseline.json` is
  unchanged, so year-scale baseline numbers remain comparable to the pre-fix tree.
- Probe 2's fixture changed as noted above; its settlement numbers are not directly comparable to
  the pre-fix `.out` (different seed quantity), but the asserted invariants (only Z-01 changes,
  mask exposure, log) are unchanged in meaning.
- No full 365-day dispatcher year was run in this environment; short `--seed 1` dispatcher probes
  plus the targeted unit suites remain the evidence base.
