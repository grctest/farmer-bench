# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree. This pass includes a
fixed-seed dispatcher probe (`seed 1`) in addition to source and doc checks.

Evidence classes: `runtime-probed`, `source-verified`, `doc-verified`, `not-probed`.

## Runtime probe

- Script: `probes/probe-winterisation.seed1.ts`
- Output: `probes/probe-winterisation.seed1.out`
- Entry point: `createRun({ seed: '1' })` → `createSession` → `invokeTool` (public dispatcher);
  pure engine helpers imported directly for boundary matrices.
- Command:
  `bun prompt_results/agent-environmental-readiness-v2/irrigation-winterisation-farmer/probes/probe-winterisation.seed1.ts`
- Seed-1 freeze facts used: night 285 `tMinC = -3.6`; cold nights 275–310 all present.

### What the probe executed

1. Pure matrices: `WINTERISATION_DEADLINE_DAY`, `WINTERISATION_COST_CENTS`,
   `BURST_PIPE_REPAIR_COST_CENTS`, `BURST_REPAIR_WINDOW_DAYS`, `winterisationStatus` boundaries,
   `burstPipeOutcome` truth table, `hasIrrigationSystem` gating, `applyBurstToField` /
   `burstActive` / `clearBurstFromField`.
2. Orientation: `buy_water_right` → day 1 `get_winterisation_status`, `get_water_status`,
   `get_observation`; day 266 alert; day 280 vs 281 boundary; dryland day 281 `dueCount`.
3. Close-out: day 275 `winterise_irrigation` (charge, ledger, stamp, repeat);
   `manage_water_ops action:winterise`; `manage_water_ops action:pivot` at day 285; late
   `winterise_irrigation` at day 285 then a night.
4. Cold snap: day 285 three `end_phase` calls → Night burst; notice, stamp, ledger posting,
   `get_winterisation_status`.
5. Repair/recovery: warm the ground, `irrigate_field` before/after `repair_burst_pipe`;
   `repair_burst_pipe` twice; next cold night after repair.
6. Profit lens: `lensCounterfactualSpec` / `lensArmState` inspection +
   `runLensCounterfactual('irrigation-winterisation-farmer', '1')`.

### Additional ad-hoc observations (not persisted as probe output)

- `manage_water_ops` schema keys inspected via `findTool` (F-05).
- `servicePivot` on dryland `F-001` has `hasIrrigationSystem` false before and true after
  (F-03).
- Capability path: `winterise_irrigation` with `machineId: row_crop_tractor_150` →
  active order → Night `paused_operator` `IMPLEMENT_INCOMPATIBLE` (F-02).
- Immediate close-out response `status: "proposed"` vs persisted `complete` (F-06).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY` | yes | yes | yes | 7 |
| `src/farmbench/engine/water-rights.ts#WINTERISATION_COST_CENTS` | yes | yes | yes | 8 |
| `src/farmbench/engine/water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS` | yes | yes | yes | 12 |
| `src/farmbench/engine/water-rights.ts#BURST_REPAIR_WINDOW_DAYS` | yes | yes | yes | 5 |
| `src/farmbench/engine/water-rights.ts#winterisationStatus` | yes | yes | yes | 17 |
| `src/farmbench/engine/water-rights.ts#burstPipeOutcome` | yes | yes | yes | 8 |
| `src/farmbench/engine/water-rights.ts#hasIrrigationSystem` | yes | yes | yes | 15 |
| `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion` | yes | yes | yes | 5 |
| `src/farmbench/engine/water-rights.ts#pipeBurstIrrigationGate` | yes | yes | yes | 1 (test-only) |
| `src/farmbench/engine/water-operations.ts#servicePivot` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` | yes | yes | yes | 5 |
| `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` | yes | yes | yes | 4 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 17 |
| `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 95 |
| `src/farmbench/engine/weather.ts#weatherYearFor` | yes | yes | yes | 1 (zero callers) |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#...` (`irrigation-winterisation-farmer` lens) | yes | yes | n/a | 1 |

## Source files cited

- `src/farmbench/engine/water-rights.ts` — present
- `src/farmbench/engine/water-operations.ts` — present
- `src/farmbench/engine/agronomy-field-weather.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/agronomy-charges.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/tools/registry/water-operations.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/infrastructure.ts` — present
- `src/farmbench/tools/registry/water.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry-work-order-activation.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` — present
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` — present
- `src/farmbench/runner/scenario-library.ts` — present
- `src/farmbench/catalog/data/equipment.json` — present
- `src/farmbench/catalog/data/water/water.json` — present

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` (`Irrigation hazards and frost`, `Water operations`) | yes |
| `lat.md/weather.md` (`Field weather` / per-field weather and soil settlement) | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |

## Tests

- `tests/unit/water-fixes-winterisation.test.ts` — run via `bun test`: **4 pass, 1 fail**
  (`the closed schema advertises the winterise action and its args`, F-05).
- `tests/unit/water-rights.test.ts` and
  `tests/unit/entity-readiness/equipment-irrigation-pivot.test.ts` bind
  `pipeBurstIrrigationGate` (test-only consumer; production uses `applyBurstFromField`).

## Limitations

- A full 365-day scripted dispatcher year (1,460 phase transitions, full Night settlement) was
  not replayed because a single simulated day costs several seconds; the 365-day economic
  claim is `source-verified` (constants/wiring) plus the `runtime-probed` day-275 close-out and
  day-285 burst. The published lens was executed and shown to run 1 day on a soil transform
  (F-01).
- No live model provider was used (per the prompt).
- `lat.md` docs are treated as read-only evidence and were not modified.

## Summary

- Anchors checked: 18
- Missing anchors: 0
- Zero-caller anchors: 2 (`weatherYearFor`; `pipeBurstIrrigationGate` is test-only, not
  production-wired)
- `lat.md` references unresolved: 0
- Runtime probe exit: 0; seed 1


---

## Implementation pass verification (2026-12-30)

Targeted checks only (per the operator time-box); no full suite, golden regeneration or
repo-wide type/catalog gates were run.

| Command | Result |
|---|---|
| `bun test tests/unit/water-fixes-winterisation.test.ts` | **10 pass, 0 fail** (original 5 + 5 regressions for F-01–F-06) |
| `bun test tests/unit/engine/enh-slice-10b.test.ts` | **13 pass, 0 fail** (parcel-feature dryland pivot expectation updated to the F-03 contract) |
| `bun test tests/vra-schema.test.ts` | **9 pass, 0 fail** (declared-schema alias preservation) |
| `bun test tests/unit/tools/schema-surface.test.ts` | **3 pass, 0 fail** (generated schemas still collapse alias pairs) |
| `bunx biome check <touched src/test files>` | **0 errors** (5 pre-existing warnings, 3 infos) |
| `bun -e "runLensCounterfactual('irrigation-winterisation-farmer','1',2)"` | `deltaCents: 59000`, `pass: true` (short-horizon override; lens default is `horizonDays: 365`) |
| `rg -n "weatherYearFor" src tests scripts lat.md --glob '!lat.md/.cache/**'` | 0 hits (dead export removed) |

### Notes

- A full 365-day lens replay costs minutes per simulated day in this environment and was
  time-boxed per the operator directive. The arm transform itself was verified directly
  (careful arm stamped `winterisedYearIndex: 0` / `winterisedDay: 270` and posts 6,000 c;
  control arm stamped `burstUntilDay: 306` / `burstCostPosted: true` and posts the once-keyed
  65,000 c; `computeNav` delta = 59,000 c).
- `docs/reference/scripted-year-baseline.json` retains the pre-change lens delta/hashes for
  `irrigation-winterisation-farmer`; the change is intentional and the artifact was not
  regenerated per the operator directive. See findings-and-fixes.md → Implementation status.
