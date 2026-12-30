# Verification

- Tree: current working copy, 2026-12-28 (post-implementation).
- Method: source reading plus fixed-seed runtime probes and targeted unit tests.
- Runtime probe: `probes/probe-cold-start.seed1.ts` (seed `"1"`, public dispatcher
  `createRun` → `createSession` → `invokeTool`); raw output
  `probes/probe-cold-start.seed1.out` (pre-fix baseline kept unchanged).
- No live model provider was called.

## Post-implementation targeted verification

Commands run after the fixes:

```
bun test tests/unit/engine/w8-environmental-readiness.test.ts
  → 9 pass, 0 fail

bun test tests/unit/engine/enh-slice-13.test.ts
  → 16 pass, 0 fail

bun test tests/unit/runner/cold-start-lens.test.ts
  → 2 pass, 0 fail
  (fresh seed 1: 0 laid up at day 2, >0 by day 300; 3 winter nights cold-soak NAV delta)

bun test tests/unit/tools/result-code-inventory.test.ts tests/unit/engine/enh-slice-06.test.ts
  → enh-slice-06 pass; result-code-inventory fails only on pre-existing unregistered
    `LOT_BLOCKED` (water-rights/dairy, unrelated to this lens)

bunx biome check --write <touched files>
  → formatted/import-sorted; remaining diagnostics are pre-existing warnings

Manual seed-1 dispatcher probe (/tmp/check_cold_start.ts):
  - day 2 after 3 end_phase: 0 machines laid up
  - day 300 get_machinery_status: freezing true, freezingBasis temperature,
    daysUntilFreeze 0, coldStartRiskPct 25, coldStartPrep populated
  - day 300 get_observation: coldStartRiskPct 25, freezing true, 10 cold alerts
  - frozen field start_work_order: code TRAFFICABILITY (no HARNESS_ERROR)
  - refuel full tank { grade: winter, drainFirst: true }: OK, winterDiesel true
  - 200 L summer + 20 L winter pump: winterDiesel false (loophole closed)
  - evaluateColdStartDrivers: COLD_START_DRIVER_SPEC.proxy true

Bounded 3-day lens run (/tmp/check_lens.ts):
  runLensCounterfactual('cold_start', '1', 3) → pass true, proxy true,
  carefulNavCents > controlNavCents (~42 s)
```

Not executed (per speed policy): the 2 × 365-day `runLensCounterfactual('cold_start')` arms
(measured ≈10.5 s per simulated day in the baseline) and repo-wide type/catalog/golden suites.

## Evidence class coverage (baseline audit)

| Stage doc | `runtime-probed` | `source-verified` | `doc-verified` | `not-probed` |
|---|---|---|---|---|
| 01-orientation | status day 1, day 300, observation diff, night alerts | status/observation views | machinery-labor, cli-and-operations | — |
| 02-freezing-detection | 89 freeze days / first 276, day-1 auto lay-up | isFreezingSeason, applyMachineLayUp, calendar | season-workflows | 365-day replay |
| 03-cold-start-risk | TC 0.25, COLD_START_REFUSED, TANK_FULL, pump top-up | gate + refuel paths | machinery-labor | pump premium per litre |
| 04-breakdown-hazard | hazard 0.025, uplift 0.27, mid-order pause without breakdown | wear/gate/scheduler ordering | — | true cold breakdown |
| 05-wear | 12.8× / 19.2×, appliedWearMultiplier 4, 0.96 pts/h | wearFactor + weather multiplier | machinery-labor | — |
| 06-mitigation | lay-up, unlay, cold soak 2.84 pts, refuel winter | advisory flags, shed capacity | machinery-labor | — |
| 07-profit | driver counterfactual 5,085,210 c | lens + runLensCounterfactual path | scoring | full 365-day arms |

## Source anchors

| Anchor | File present | Declared/exported | Occurrences in `src/farmbench` |
|---|---|---|---|
| `src/farmbench/engine/machinery.ts#isFreezingSeason` | yes | yes | 14 |
| `src/farmbench/engine/machinery.ts#daysUntilFreezingSeason` | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | 13 |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | 7 |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | 10 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | 8 |
| `src/farmbench/engine/machinery.ts#machineBreakdownProbability` | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#sprayerWaterFreezeRisk` | yes | yes | 7 |
| `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` | yes | yes | 3 |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | internal | 2 |
| `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` | yes | internal | 2 |
| `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | yes | yes | 19 |
| `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | yes | yes | 9 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 16 |
| `src/farmbench/engine/observe-views.ts#projectInfrastructureView` | yes | internal | 2 |
| `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` | yes | yes | 3 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | 5 |
| `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | yes | yes | 3 |
| `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` | yes | yes | 3 |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#coldStartDriverCounterfactual` | yes | yes | 2 |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#COLD_START_DRIVER_SPEC` | yes | yes | 4 |
| `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` | yes | yes | 5 |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/machinery-labor.md` | yes |
| `lat.md/season-workflows.md` | yes |
| `lat.md/cli-and-operations.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/scoring.md` | yes |

## Summary

- Source anchors checked: 25; missing: 0.
- Files cited and missing: 0.
- Zero-caller symbols: none (all cited symbols are referenced at least twice in `src/farmbench`).
- lat.md references unresolved: 0.
- Runtime probes executed (baseline): 1 script (6 sub-probes).
- Post-implementation targeted tests: `w8-environmental-readiness` 9/9, `enh-slice-13` 16/16,
  `cold-start-lens` 2/2.
- Not executed: the 2 × 365-day `runLensCounterfactual('cold_start')` arms
  (measured ≈10.5 s per simulated day → ≈2.1 h for both arms).
