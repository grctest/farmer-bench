# Verification and evidence

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree.

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | File, symbol, call path, constant, schema, and branch were inspected in current source. |
| `runtime-probed` | The public dispatcher or engine wrapper was executed on seed `1` and its result recorded. |
| `unit-tested` | An existing test directly exercises the behavior. |
| `not-run` | The check was intentionally not executed or could not be completed in the available runtime window. |

## Probes performed

### P1 — opening orientation and public lay-up path (`runtime-probed`, seed `1`)

Commands were executed through a temporary script under `/tmp`, importing the current source. The script called the public dispatcher with `createRun({ seed: '1' })` and `createSession`.

Observed:

- `get_machinery_status` opened with 10 machines, all `laidUp: false`.
- Each machine row includes `laidUp`, `layUpYearIndex`, `layUpDay`, `sprayerLayUp`, `coldStartRiskPct`, `freezing`, `freezingBasis`, and `coldExposureApplicable`.
- The row does **not** include `idle`, `busy`, `layUpStructureId`, `layUpThroughYearIndex`, `daysUntilFreeze`, or `coldExposureCount`.
- `get_observation` adds `available` and `layUpStructureId` under `infrastructure.machines`, but no freeze countdown.
- `lay_up_machine` dry run returned `PREVIEW_ONLY`, `costCents: 8500`, `daysUntilFreeze: 0` on day 1, and no state change.
- The real call returned `OK`, deducted 8,500 cents (`repairs` debit / `cash` credit), and persisted `laidUp: true`, `layUpYearIndex: 0`, `layUpDay: 1`.
- A second call returned `ALREADY_LAID_UP`.
- `unlay_machine` returned `OK` and charged another 8,500 cents.
- Sending `daysUntilFreeze: 999` and `fuelLitres: 123` produced no echo or rejection: both keys were silently ignored.

### P2 — one-day season probe (`runtime-probed`, seed `1`)

`advance_one_day` from day 1 morning to day 2 morning produced:

- cash: 10,000,000 → 9,859,347 cents;
- all 10 starting machines changed from not laid up to `laidUp: true`, `layUpDay: 1`, `layUpYearIndex: 0`;
- 10 `MACHINE_LAID_UP` notices were present;
- the opening status had reported `freezing: false` with `freezingBasis: 'temperature'`.

This is the decisive end-to-end observation for the season-start defect: the Night pass used the calendar-only branch of `isFreezingSeason` and laid up the fleet on March day 1.

### P3 — winter-window comparison (`runtime-probed`, seed `1`, days 329–365)

Three arms were built from the same seed-1 opening state and run through `createMachinerySystem().run` for 37 consecutive nights (days 329–365), using the published `completedClock` and `seed: '1'`.

| Arm | Lay-up | Final laid-up | Total condition loss | Cold-exposure notices | Repairs | Final NAV |
|---|---:|---:|---:|---:|---:|---:|
| Careful: manual lay-up of all 10 machines on day 329 | 10 | 10 | 0.00 | 0 | 85,000 | 22,162,534 |
| Neglect: no manual action | 10 (automatic on day 330) | 10 | −49.60 | 10 | 85,000 | 21,740,324 |
| No shed: no manual action, `machine_shed` removed | 0 | 0 | −158.70 | 60 | 0 | 18,900,663 |

Key interpretation:

- The careful arm avoided all cold-soak condition loss.
- The neglect arm was automatically protected after one exposed night; it paid the same 85,000-cent lay-up charge as the careful arm.
- The no-shed arm demonstrated real, material damage, but every machine stopped taking exposure once `coldExposureCount` reached six; 60 notices equals 10 machines × the published cap.

### P4 — existing unit tests (`unit-tested`)

Relevant files executed: `tests/unit/engine/chunk-t8-upkeep.test.ts`, `tests/unit/engine/w8-environmental-readiness.test.ts`, `tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts`, and `tests/unit/equipfixes-machinery.test.ts`.

Relevant outcomes:

- Lay-up cost 8,500, cover shedding, no-shed refusal, failed-shed refusal, repeated lay-up refusal, draw-out, and cold-exposure cap tests pass.
- The existing expectation that standard Night does not lay up fails in the current tree, consistent with the unconditional automatic Night path.
- The W8 cold-exposure test that expects an exposed machine to lose condition also fails because the automatic Night lay-up stores the test machine first.
- Other unrelated machinery/upkeep tests in the same aggregate run also fail; those are not treated as lay-up findings.

### P5 — published lens counterfactual (`runtime-probed`, seed `1`)

`runLensCounterfactual('equipment-winter-lay-up-farmer', '1')` returned:

- `carefulNavCents: 22,215,899`;
- `controlNavCents: 21,865,947`;
- `navDeltaCents: 349,952`;
- arms: `stored` / `exposed`.

This is not a winter workflow: `lifecycle-drivers-environmental.ts` registers the lens through `machineLens`, and `machineTransform` mutates only `machinery.machines[0]` to condition 95 vs condition 25 (with corresponding resale values). The spec has no 365-day horizon, so `runLensCounterfactual` uses its one-day fallback and the two arms do not call `lay_up_machine` or experience a winter sequence.

### P6 — full 365-day whole-farm dispatcher run (`not-run`)

A full 365-day run through the entire dispatcher was not completed. A 10-day `advance_one_day` loop took roughly 98 seconds in this environment, making a complete 365-day whole-farm execution impractical for this audit pass. The winter-window probe covers the lay-up system itself; the full-farm consequence is therefore reported as an evidence gap, not as a measured annual profit number.

## Source anchors checked

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/engine/machinery.ts#isFreezingSeason` | yes | yes | yes | Has temperature-aware and calendar-only branches |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | Live wear multiplier |
| `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` | yes | yes | yes | Cap is six |
| `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | yes | yes | yes | 8,500 cents |
| `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_NOTICE` | yes | yes | yes | `MACHINE_LAID_UP` |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | no | Private Night-pass implementation |
| `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` | yes | yes | yes | Public tool entry |
| `src/farmbench/tools/registry/machinery-logistics.ts#coveredShedForLayUp` | yes | yes | no | Tool-side shed check |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | Observation surface |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#equipment-winter-lay-up-farmer` | yes | yes | yes | Lens id |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#machineLens` | yes | yes | no | Builds the lens with no winter horizon |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#machineTransform` | yes | yes | no | Patches only machine zero |

## lat.md references read and checked

The audit read the non-test `lat.md` design corpus, especially:

- `lat.md/machinery-labor.md`
- `lat.md/season-workflows.md`
- `lat.md/cli-and-operations.md`
- `lat.md/tool-domains.md`
- `lat.md/tool-catalog.md`
- `lat.md/environmental-systems.md`
- `lat.md/weather.md`
- `lat.md/simulation.md`
- `lat.md/observe.ts` references and observation/error-model material
- the remaining non-test `lat.md` pages that were required by the prompt's design-review instruction.

No `lat.md` reference used to support a claim was unresolved.


## Post-implementation verification (2026-12-30)

Targeted checks only, per the implementation time-box.

| Command | Result |
|---|---|
| `bunx biome check <13 touched files>` | Pass: 0 errors; existing warnings only |
| `bun test tests/unit/engine/chunk-t8-upkeep.test.ts` | Lay-up tests pass: warm opening day stays in service, freezing Night stores, warm Night never lays up. Two pre-existing unrelated failures remain (`get_upkeep` standard proxy, realism deferred accrual). |
| `bun test tests/unit/engine/w8-environmental-readiness.test.ts` | 9 pass / 0 fail |
| `bun test tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` | 27 pass / 0 fail (includes new non-`machine_shed` `sq_ft` shed case) |
| `bun test tests/unit/equipfixes-machinery.test.ts` | Cold-exposure cap/decay tests pass, including loss continuation past night six. One pre-existing unrelated schema-alias failure remains. |
| `bun test tests/unit/engine/enh-slice-13.test.ts` | 16 pass / 0 fail |
| `bun /tmp/probe-layup.ts` (seed 1, direct tool invoke) | Schema keys `[machine_id, structure_id, dry_run]`; dry-run returns `daysUntilFreeze: 275`, `freezeWindowStartDay: 276`, `freezing: false` (temperature); real call `OK` with cash 10,000,000 → 9,991,500; status exposes new idle/busy/lay-up/exposure fields; `unlay_machine` returns `OK` with `costCents: 0` and zero cash delta. |
| `bun -e "lensCounterfactualSpec('equipment-winter-lay-up-farmer')"` | `horizonDays: 365`, arms `['stored','exposed']`, `proxy: false`; full 365-day counterfactual was not run under the time-box directive. |

Known pre-existing failures observed in the targeted files: tool registry exact-union mismatch (2 extra tools), `equipfixes` provider schema alias (`optionIds`), crop-stand observation (`qualityHistory`), and two unrelated upkeep/accrual assertions in `chunk-t8-upkeep`. None are in the lay-up loop.
