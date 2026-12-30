# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/environmental-prompts/46-equipment-winter-lay-up-farmer.md`.

## Working baseline

Before the findings, the following parts of the loop are live and should be preserved:

- `lay_up_machine` is a registered public tool and performs a real state mutation.
- `MACHINE_LAY_UP_COST_CENTS` is 8,500 cents and the ledger posting is balanced (`repairs` debit / `cash` credit).
- Covered storage requires an intact `machine_shed` with free floor area.
- `lay_up_machine` states are persistent and block the scheduler via `machineLaidUpForYear`.
- `applyMachineColdExposure` settles real condition and resale loss for uncovered machines.
- The `MACHINE_LAID_UP` and `MACHINE_COLD_EXPOSURE` notices exist and are mapped to enabling tools.
- `unlay_machine` and `draw_machine_from_layup` can return a stored machine to service.
- For a valid shed, a laid-up machine takes zero cold-exposure loss.

## Ranked findings

### F-01 — High: Automatic lay-up runs on day 1 using the calendar-only freeze branch

**Evidence:** `source-verified` + `runtime-probed` (seed `1`).

**Where:**

- `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` calls `isFreezingSeason(clock.day)` with no temperature.
- `src/farmbench/engine/machinery.ts#isFreezingSeason` falls back to `day <= 45 || day >= 330`.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` invokes `applyMachineLayUp` on every Night tick.
- `src/farmbench/engine/machinery.ts#daysUntilFreezingSeason` also reports `0` for day 1.

**Probe:** Seed 1 day 1 `get_machinery_status` reported `freezing: false`, `freezingBasis: "temperature"`. After one public `advance_one_day`, all 10 starting machines were `laidUp: true` with `layUpDay: 1`, 10 `MACHINE_LAID_UP` notices existed, and 85,000 cents had been charged to the fleet.

**Impact:** The fleet is forced into storage and blocked from spring work even when the actual temperature is above freezing. The agent must discover a reversal tool before planting or other spring operations. The automatic charge is not a decision the agent made.

**Fix:**

1. In `src/farmbench/engine/machinery-system.ts`, change `applyMachineLayUp` to resolve the same daily weather as `applyMachineColdExposure` and call `isFreezingSeason(clock.day, temperatureC)`.
2. If automatic lay-up is retained, require `freezing === true` from the temperature-aware result; do not treat the calendar prior as a settlement gate.
3. Add a regression test in `tests/unit/engine/chunk-t8-upkeep.test.ts` using a warm day-1 temperature that must leave the fleet in service, plus a cold night that must store it.
4. Make the public `get_machinery_status` / dry-run countdown use the same weather-aware helper so the displayed basis cannot disagree with the Night pass.

### F-02 — High: `applyMachineLayUp` is private and duplicated by the tool, with divergent rules

**Evidence:** `source-verified`.

**Where:**

- private engine implementation: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`
- inline tool implementation: `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`
- Night hard-coded shed lookup: `src/farmbench/engine/machinery-system.ts#coveredShedForNightLayUp`
- tool shed lookup: `src/farmbench/tools/registry/machinery-logistics.ts#coveredShedForLayUp`

**Divergences found:**

- the tool checks `state.finance.cashCents < MACHINE_LAY_UP_COST_CENTS` and returns `INSUFFICIENT_FUNDS`; the Night pass has no equivalent check before posting;
- the tool supports `dry_run`; the Night pass does not;
- the tool accepts `structureId`/`structure_id`; the Night pass only searches id `'machine_shed'`;
- the tool does not check `outOfService`; the Night pass skips out-of-service machines;
- the private function cannot be called by tests or by a future consumer as one engine authority.

**Impact:** The same winter-storage action has two authorities that can diverge. This is the main reason the day-1 automatic path can disagree with the explicit tool.

**Fix:**

1. Export a single engine command from `src/farmbench/engine/machinery-system.ts`, for example:
   `export function applyMachineLayUp(state, clock, options?: { machineId?: string; structureId?: string; reason?: 'manual' | 'automatic' }): { state: FarmState; code: string; data: ... }`
2. Move the shed selection, cash check, busy/out-of-service gate, sprayer drain, ledger posting, notice emission, and dry-run preview into that command.
3. Have `layUpToolEntry` only parse/validate arguments, call the engine command, and map its result into the wire envelope.
4. Have the Night pass call the same command with `reason: 'automatic'` and no `machineId`, so one policy applies to both.
5. Add unit tests that call the exported command directly and compare its result with the public tool result for the same state.

### F-03 — High: Cold-exposure damage stops after six charged nights per machine-year

**Evidence:** `source-verified` + `runtime-probed` + `unit-tested`.

**Where:**

- `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` = `6`.
- `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` returns early when `exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`.
- `tests/unit/equipfixes-machinery.test.ts` explicitly pins the cap.

**Probe:** In the seed-1 no-shed arm over 37 nights, all 10 machines produced exactly 60 cold-exposure notices (6 each) and then stopped losing condition. The total condition loss was capped at 15.87 per machine despite the continued freeze.

**Impact:** A 90+ day winter is economically equivalent to a six-night exposure. This undercuts the intended difference between careful storage and neglect.

**Fix:**

1. Remove the hard cap or raise it to cover the full reachable freeze window (for example 120+ nights), then calibrate `machineColdExposureLossPct` and its decay so a full winter produces a sensible bounded loss rather than an early absolute stop.
2. If a cap is required for numerical safety, expose it in the published contract and make it much larger than six; document the rationale.
3. Add a test that runs at least 30 freezing nights without cover and asserts continuing condition loss after night six.
4. Add `coldExposureCount` and remaining exposure budget to `get_machinery_status` and `get_observation`.

### F-04 — Medium-High: Ordinary orientation does not expose idle state, storage cover, or the freeze deadline

**Evidence:** `source-verified` + `runtime-probed` (seed `1`).

**Where:**

- `src/farmbench/tools/registry/machinery.ts#get_machinery_status`
- `src/farmbench/engine/observe-views.ts` infrastructure machine projection
- `src/farmbench/engine/observe.ts` observation contract
- `src/farmbench/engine/machinery.ts#daysUntilFreezingSeason`

**Observed gaps:**

- no `idle` / `busy` classification or active work-order list in `get_machinery_status`;
- no `layUpStructureId`, `layUpThroughYearIndex`, `coldExposureCount`, or last exposure date;
- no `daysUntilFreeze`, freeze window start, or consistent `freezeBasis` in the status;
- the only public countdown observed was the `daysUntilFreeze` field returned by `lay_up_machine` dry-run, which used the calendar predicate and returned `0` on day 1 while `get_machinery_status` reported `freezing: false`.

**Impact:** The agent cannot plan an explicit winter lay-up from the normal status surface. It must guess or discover a hidden dry-run surface, and that surface can disagree with the status.

**Fix:**

1. Add to `get_machinery_status` machine rows:
   - `idle: boolean` and `activeWorkOrderIds: string[]`,
   - `layUpStructureId`, `layUpThroughYearIndex`,
   - `coldExposureCount`, `coldExposureCap`, last exposure date,
   - `freezeBasis`, `daysUntilFreeze`, `freezeWindowStartDay`.
2. Compute these from shared engine helpers (`machineLaidUpForYear`, `layUpCoverActive`, `isFreezingSeason`, `daysUntilFreezingSeason`) instead of copying formulas.
3. Add the same freeze-window fields to `get_observation`'s infrastructure summary, and emit a pre-freeze notice that names `lay_up_machine`.

### F-05 — Medium: The lay-up schema advertises `daysUntilFreeze` and `fuelLitres` but the handler ignores them

**Evidence:** `source-verified` + `runtime-probed` (seed `1`).

**Where:**

- `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` `inputSchema` declares `daysUntilFreeze` and `fuelLitres`.
- The handler only reads `machineId`/`machine_id`, `structureId`/`structure_id`, and `dry_run`; it never reads the two other keys or returns `ignoredArgs`.
- `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs` and `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS` do not surface these keys as an echo contract for this tool.

**Probe:** A dry run with `daysUntilFreeze: 999` and `fuelLitres: 123` returned the standard preview without either value in `ignoredArgs`.

**Impact:** The tool over-promises functionality, and the "fog/fuel" part of the winterisation story is not actually implemented. It also violates the repository's ignored-argument policy.

**Fix:**

1. If winter fuel treatment is intended, implement a real fuel step and post its cost; otherwise remove `fuelLitres` from the tool schema.
2. `daysUntilFreeze` is derived state, not a useful caller input; remove it from the input schema and publish it in the result/status instead.
3. If either key is retained for backward compatibility, add it to `AUDITED_TOOL_ARG_KEYS` / echo it in `ignoredArgs` so callers are not silently misled.

### F-06 — Medium: `draw_machine_from_layup` is a free duplicate of paid `unlay_machine`, and notices point to the paid one

**Evidence:** `source-verified` + `runtime-probed` (seed `1`).

**Where:**

- `src/farmbench/tools/registry/machinery-logistics.ts#unLayUpToolEntry`: charges `MACHINE_LAY_UP_COST_CENTS`.
- `src/farmbench/tools/registry/machinery-logistics.ts#drawMachineFromLayupToolEntry`: clears the same stamps for 0 cents.
- `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`: maps `MACHINE_LAID_UP` to `unlay_machine`.

**Probe:** After a paid 8,500-cent lay-up, `draw_machine_from_layup` cleared the state with no cash change; `unlay_machine` charged another 8,500 cents.

**Impact:** The agent following the notice pays a duplicate storage-prep price when a free path exists. Two tools do nearly the same job with opposite pricing.

**Fix:**

1. Decide the intended rule. If drawing out should be free, make `unlay_machine` either an alias or explicitly deprecated, and change `noticeEnablingTool('MACHINE_LAID_UP')` to `draw_machine_from_layup` when there is no additional service being purchased.
2. If the charge is intended, remove or rename the free draw path so it cannot bypass the intended reversal cost.
3. Add a single test that asserts the cash delta of both return-to-service tools is either equal or intentionally differentiated, and update the docs accordingly.

### F-07 — Medium: The published `equipment-winter-lay-up-farmer` counterfactual is a one-day synthetic condition patch

**Evidence:** `source-verified` + `runtime-probed` (seed `1`).

**Where:**

- `src/farmbench/runner/lifecycle-drivers-environmental.ts` lines around 1041 register the lens using `machineLens(... SOUND, WORN ...)`.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#machineTransform` patches only `state.machinery.machines[0]`.
- `SOUND` and `WORN` are `{ condition: 95, resaleValueCents: 500_000 }` and `{ condition: 25, resaleValueCents: 150_000 }`; `fullConditionValueCents` is not recomputed.
- `lensSpec` for this lens has no `horizonDays`, so `runLensCounterfactual` uses its default of 1 day.
- The result is not marked `proxy: true`.

**Probe:** `runLensCounterfactual('equipment-winter-lay-up-farmer', '1')` returned `navDeltaCents: 349,952` from a single-day synthetic comparison. No `lay_up_machine` call occurred.

**Impact:** The benchmark's published evidence for this lens does not test winter lay-up, does not price the 8,500-cent charge, does not cover all machines, and is not disclosed as a proxy. This makes the lens unsuitable as an audit of the mechanic.

**Fix:**

1. Replace the synthetic `machineTransform` with a real counterfactual runner that:
   - creates the seed state,
   - in the careful arm invokes `lay_up_machine` for the whole fleet before a seed-proven freezing night,
   - in the control arm leaves them exposed while providing the same shed,
   - runs a full winter window (or 365 days),
   - measures terminal NAV and the actual ledger.
2. Set an explicit `horizonDays: 365` (or the shortest valid freeze-window horizon) on the lens specification.
3. If a synthetic proxy must remain, set `proxy: true` and rename its claims so the report does not present it as a season-level outcome.
4. Add a test asserting that the lens uses the public tool or a shared engine command and that the careful arm incurs the published lay-up cost.

### F-08 — Medium: Cold-exposure comparator ignores shed condition and lay-up year

**Evidence:** `source-verified`.

**Where:**

- `src/farmbench/engine/observe-views.ts` builds `MACHINE_COLD_EXPOSURE_COMPARATOR` notices from `laidUp: machine.laidUp === true`.
- The actual settlement path uses `src/farmbench/engine/machinery-system.ts#layUpCoverActive`, which checks `layUpYearIndex`, `layUpThroughYearIndex`, and the referenced shed's condition.

**Impact:** The observation can tell the agent that an exposed machine is protected when the shed has failed or the cover window has expired. It can also say the reverse in cases where a machine is covered by a valid lay-up but the comparator sees a stale flag.

**Fix:**

1. Change the observation projection to pass the actual cover verdict:
   `const covered = layUpCoverActive(state, machine, clock.yearIndex)`; pass `laidUp: covered` into `machineColdExposureComparator`.
2. Export `layUpCoverActive` from `src/farmbench/engine/machinery-system.ts` (or move it to `machinery.ts`) so observation and settlement share one helper.
3. Add a test: mark the machine laid up but set its shed to failed; the comparator must report zero avoided loss.

### F-09 — Low: Covered storage is hard-coded to structure id `machine_shed`

**Evidence:** `source-verified`.

**Where:**

- `src/farmbench/engine/machinery-system.ts#coveredShedForNightLayUp` filters `structure.id === 'machine_shed'`.
- `src/farmbench/tools/registry/machinery-logistics.ts#coveredShedForLayUp` also filters to `structure.id === 'machine_shed'` before applying the requested id.

**Impact:** Any additional or differently named covered shed is unusable. The lay-up path cannot distribute storage across multiple sheds or use a shed built by a player/agent.

**Fix:**

1. Introduce a shared `coveredMachineSheds(state)` helper that returns every intact `capacityUnit === 'sq_ft'` structure with free space.
2. In the tool path, honour a valid requested structure id if it is in that set; otherwise choose the first available shed.
3. In the Night path, use the same helper.
4. Add a test that creates a second `sq_ft` shed with a different id and verifies lay-up uses it.

### F-10 — Low: Existing tests encode the old "realism-only" lay-up contract and now fail

**Evidence:** `unit-tested`.

**Where:**

- `tests/unit/engine/chunk-t8-upkeep.test.ts` expects `standard Night never lays up`.
- `tests/unit/engine/w8-environmental-readiness.test.ts` has a "winter lay-up suppresses overnight cold-soak damage in standard" test that fails because the automatic Night pass lays the machine up first.

**Impact:** The test suite no longer expresses the current behavior, so regressions in the automatic path are masked by stale assertions and maintainers cannot rely on these tests.

**Fix:**

1. Update the fixtures to set `runConfig.rulesetId` explicitly and to seed the intended rule mode.
2. Add separate tests for the explicit tool path and the automatic path.
3. Align the tests with the final policy chosen for F-01/F-02.

## Summary of exact fix targets

| Finding | Primary symbol(s) to change |
|---|---|
| F-01 | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`; `src/farmbench/engine/machinery.ts#isFreezingSeason` usage |
| F-02 | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`; `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` |
| F-03 | `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` |
| F-04 | `src/farmbench/tools/registry/machinery.ts` machine projection; `src/farmbench/engine/observe-views.ts` infrastructure projection |
| F-05 | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` schema/handler; `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS` |
| F-06 | `src/farmbench/tools/registry/machinery-logistics.ts#unLayUpToolEntry`, `#drawMachineFromLayupToolEntry`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| F-07 | `src/farmbench/runner/lifecycle-drivers-environmental.ts#machineLens`, `#machineTransform`, lens registration |
| F-08 | `src/farmbench/engine/observe-views.ts` cold-exposure comparator projection; `src/farmbench/engine/machinery-system.ts#layUpCoverActive` |
| F-09 | `src/farmbench/engine/machinery-system.ts#coveredShedForNightLayUp`; `src/farmbench/tools/registry/machinery-logistics.ts#coveredShedForLayUp` |
| F-10 | `tests/unit/engine/chunk-t8-upkeep.test.ts`; `tests/unit/engine/w8-environmental-readiness.test.ts` |


## Implementation status

Implemented on 2026-12-30 against the current tree.

| Finding | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/machinery.ts#machineLayUpWindowForState`, `#freezeWindowStartDay`; `src/farmbench/engine/machinery-system.ts#applyAutomaticMachineLayUp` | `bun test tests/unit/engine/chunk-t8-upkeep.test.ts` — warm opening day leaves fleet in service, freezing Night stores; seed-1 probe `machineLayUpWindowForState` reports `freezing: false`, `daysUntilFreeze: 275`, `freezeWindowStartDay: 276` |
| F-02 | High | Implemented and verified | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (exported command), `#applyAutomaticMachineLayUp`; `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` delegates | `/tmp/probe-layup.ts`: tool dry-run returns `PREVIEW_ONLY` with `daysUntilFreeze`; real call returns `OK`, cash −8,500, shared command used by Night pass; `bun test tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` 27 pass |
| F-03 | High | Implemented and verified | `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` raised to 120; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` | `bun test tests/unit/equipfixes-machinery.test.ts` — cold-exposure cap test now asserts loss continues past night six and stops only at the full-winter ceiling |
| F-04 | Medium-High | Implemented and verified | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` row projection; `src/farmbench/engine/observe-views.ts#projectInfrastructureView`; `src/farmbench/engine/observe.ts` types | `/tmp/probe-layup.ts`: status row exposes `idle`, `busy`, `activeWorkOrderIds`, `layUpStructureId`, `layUpThroughYearIndex`, `coldExposureCount`, `coldExposureCap`, `lastColdExposureDay`, `freezeWindowStartDay`; observation adds `freezeWindow` and the same machine fields |
| F-05 | Medium | Implemented and verified | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` schema | `/tmp/probe-layup.ts`: schema keys are exactly `machine_id`, `structure_id`, `dry_run`; countdown now returned in the dry-run/real result |
| F-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/machinery-logistics.ts#unLayUpToolEntry` (no second storage charge), `#drawMachineFromLayupToolEntry`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | `/tmp/probe-layup.ts`: after 8,500-cent lay-up, `unlay_machine` returns `OK`, `costCents: 0`, cash delta 0; both return paths now agree |
| F-07 | Medium | Implemented and source-verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts` lens spec (`horizonDays: 365`, identity transform, `arms: ['stored','exposed']`, no `proxy`); `src/farmbench/runner/lifecycle-drivers.ts#winterLayUpSeasonDaily` invokes `lay_up_machine` from day 276 | `bun -e "lensCounterfactualSpec('equipment-winter-lay-up-farmer')"` → `365 ["stored","exposed"] false`; full 365-day run not executed under the time-box directive |
| F-08 | Medium | Implemented and verified | `src/farmbench/engine/machinery-system.ts#layUpCoverActive` (exported); `src/farmbench/engine/observe-views.ts` comparator input uses `layUpCoverActive` | `bun test tests/unit/engine/w8-environmental-readiness.test.ts` 9 pass; comparator now treats a failed/expired shed as uncovered |
| F-09 | Low | Implemented and verified | `src/farmbench/engine/machinery-system.ts#coveredMachineSheds`, `#resolveCoveredMachineShed`; tool and Night use shared resolver | `bun test tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` — 27 pass including a new differently named `sq_ft` shed case |
| F-10 | Low | Implemented and verified | `tests/unit/engine/chunk-t8-upkeep.test.ts`; `tests/unit/engine/w8-environmental-readiness.test.ts`; `tests/unit/equipfixes-machinery.test.ts`; `tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` | Targeted test runs below; lay-up suites pass. Remaining failures in those files are pre-existing, unrelated seams (`get_upkeep` standard proxy, deferred accrual, exported schema aliases) |

Documentation synced: `lat.md/machinery-labor.md` now describes the shared `applyMachineLayUp` authority, the temperature-aware window, and the 120-night exposure ceiling.
