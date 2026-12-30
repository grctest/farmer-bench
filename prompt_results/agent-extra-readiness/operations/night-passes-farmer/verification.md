# Verification

Re-derived on 2026-12-29 from the current `src/`, `lat.md/` and probe results
for `prompts/extra-prompts/operations/08-night-passes-farmer.md`.

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read the current file and symbol; traced the live caller in `src/` (not just the declaration). |
| `runtime-probed` | Executed through the public dispatcher (`createRun` → `createSession` → `invokeTool`) with fixed seed `'1'`; output saved under `probes/`. |
| `docs-verified` | Checked a claim against the current `lat.md` text and/or the committed reference artifact. |
| `test-verified` | Ran the repository's existing tests for this surface. |
| `reference-artifact` | Read a committed artifact under `docs/reference/`. |

## Source anchors and live callers

| Anchor | File present | Symbol present | Live caller chain |
|---|---|---|---|
| `src/farmbench/engine/automation.ts#runNightAutomations` | yes | yes | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` → line 2326 (night branch) |
| `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` | yes | yes | `src/farmbench/tools/registry/operations.ts#set_automation`, `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation`, `src/farmbench/engine/observe-views.ts#projectAutomationView` |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | `src/farmbench/engine/facade.ts#endPhase` → `runTick` |
| `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` | yes | yes | `src/farmbench/engine/systems.ts#createStandardSystems` → `runTick` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | dispatcher `get_observation`; provider prompt builder |
| `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` | yes | yes | `src/farmbench/tools/registry/operations.ts#buy_automation` |
| `src/farmbench/engine/automation-assets.ts#assetForRule` | yes | yes | `src/farmbench/engine/automation.ts#runNightAutomations` |
| `src/farmbench/engine/automation-assets.ts#boundAssetIdsForRules` | yes | yes | `runNightAutomations`, `projectAutomationView` |
| `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` | yes | yes | `src/farmbench/engine/automation.ts#executeAutomationAsset` |
| `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | yes | yes | `automation-assets.ts`, `observe-views.ts`, `operations.ts` |
| `src/farmbench/tools/registry/operations.ts#set_automation` | yes | yes | registered tool `set_automation` |
| `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase` | yes | yes | dispatcher `end_phase` |
| `src/farmbench/providers/prompt.ts` evening note | yes | n/a | provider prompt assembly at line 653 |

No documented helper in the audited path lacked a live caller.
`automationRepairCostCents`, `automationRuleAssets`,
`automationLabourHoursForState`, `installedSecurityCameras`,
`serviceAutomationAsset`, `sellAutomationAsset`, `installGenerator`, and
`AUTOMATION_EXCHANGE_CAPABILITIES` all have at least one live call site in
`src/farmbench/`.

## Fixed-seed (`--seed 1`) dispatcher probes

All probe sources and captured outputs live in `probes/`; commands were run
from the repository root with `bun <probe path>`.

### 1. Tool surface and orientation — `probe-night-passes-surface.seed1`

Observed:

- `set_automation`, `buy_automation`, `sell_automation`,
  `service_automation`, `get_automation_status`, `manage_water_ops` are all in
  `availableTools(session)`.
- After `set_automation` calls, `get_automation_status` and
  `buildObservation(...).infrastructure.automation` both list the rules.
- `ruleKinds` is exactly
  `["irrigation_timer","frost_heater","auto_feeder","security","overnight_work_continuation","set_milking"]`.
- `buildObservation` exposes `infrastructure.automation.rules` even though
  there is no other top-level automation key.

### 2. All six rule kinds across one Night — `probe-night-passes-rules.seed1`

Observed:

- Registration order was preserved in `lastAutomationNight.executions`
  (R0…R5 in the exact order added).
- `irrigation_timer` created `WO-AUTO-R0-irrigation_timer-0-1`
  (`status: proposed`, `createdTick: 3`, `fieldId: F-001`, 40 acres).
- The other five kinds all returned `applied: false, reason:
  no_execution_seam`.
- Night produced 11 automation notices for six rules.
- The evening `end_phase` moved `day 1 evening (tick 2)` to `day 2 morning
  (tick 4)` and stamped `lastAutomationNight = { yearIndex: 0, day: 1 }`.

### 3. Capital automation — `probe-night-passes-capital.seed1`

Observed:

- `buy_automation` succeeded for `auto_feeder` (2,500,000¢),
  `ventilation_controller` (1,800,000¢) and `security_camera` (400,000¢);
  `robotic_milker` was refused with `SCALE_NOT_MET` (`currentScale: 0` on the
  60-layer herd because the profile targets `dairy_cow`).
- On the seed-1 day-1 frost Night: layer ration 2,000 → 1,880 kg, herd
  `feedReserveKg` 0 → 118.35 (after the later livestock tick), health 80 →
  62.5, automation annual maintenance posted 330,000¢, automation labour
  upkeep posted 1,350¢ (0.75 h × 1,800¢/h), all three asset conditions
  100% → 99%.
- All three rule executions were recorded, in order. `R-security`
  (`security_camera`) was recorded `applied: true` even though the effect is
  documented `notice_only` (finding F4).

### 4. Five-day walk — `probe-night-passes-multiday.seed1`

Observed (reflection windows closed with `end_day`, mirroring the scripted day
loop):

- Day 1: `irrigation_timer` creates one work order; `auto_feeder` reports
  `no_execution_seam`.
- Days 2–5: `irrigation_timer` reports `already_scheduled` (the same proposed
  order remains); `auto_feeder` keeps reporting `no_execution_seam`.
- The runner fired every night, in rule order, with `lastAutomationNight` day
  advancing 1 → 5. Notices grew 20 → 48; automation notices 15 total.

### 5. Observation after Night — `probe-night-passes-observation.seed1`

Observed:

- `buildObservation(...).infrastructure.automation` has keys
  `rules, ruleCount, ruleKinds, assets, totalLoadKw, backupCapacityKw,
  loadWithinBackup, labour, maxAssets, catalog, lastNight`.
- `lastNight` contains the full executions (ruleId, kind, applied, reason) for
  the last Night only.
- `get_automation_status` returns `rules` and the asset/profiles surface, but
  has no `lastNight` field.

### 6. Year-boundary Night — `probe-night-passes-year-boundary.seed1`

Observed: with the clock staged at day 365 Night (tick 1459), one `end_phase`
returned `OK`, produced `WO-AUTO-R-year-0-365` at tick 1459, recorded
`lastAutomationNight = { yearIndex: 0, day: 365 }`, and rolled the clock to
`yearIndex: 1, day: 1, morning, ticks: 1460`.

### 7. Auto-activation diagnostic — `probe-night-passes-dispatch-order.seed1`

Observed: with `autoActivateIrrigationEnabled: true` and a free
`irrigation_pivot` machine installed on `F-001` (but no
`irrigation_controller` asset), the rule still reported:

> `no free irrigation pivot machine is available for F-001`

This confirms F1's misattribution.

### 8. Same-kind overwrite — `probe-night-passes-rule-overwrite.seed1`

Observed: two `set_automation` calls of kind `irrigation_timer` without
`ruleId` both returned `OK`, leaving one stored rule (`AUTO-irrigation_timer`)
with the second call's parameters.

### 9. Provider-visible schema — `probe-night-passes-schema.seed1`

Observed: `set_automation` exposes 48 properties with
`additionalProperties: false`; `rule_type`, `rule_id`, `field_id`, `herd_id`,
`assetId`, `triggerPct`, `amount`, `cancel` and `enabled` are present, while
none of the camelCase aliases (`ruleType`, `ruleId`, `fieldId`, `herdId`) is.
`buy_automation`, `service_automation` and `get_automation_status` expose
smaller generic fallbacks.

## Documentation checks

- `lat.md/scheduler.md#Standing night automations` — read; its "after the
  scheduler pass" sentence conflicts with both the same file's
  `#Scheduling loop` and the code (F5).
- `lat.md/scheduler.md#Capital automation` — read; asset/rule mapping matches
  `AUTOMATION_ASSET_PROFILES`.
- `lat.md/simulation.md#Tick ordering` / `#Phase clock` — read; `runTick`
  advances the clock first and passes `completedClock`, which is what makes the
  night→morning boundary the runner's trigger.
- `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/tools.md`,
  `lat.md/tool-catalog.md`, `lat.md/finance-night.md`,
  `lat.md/runner-internals.md`, `lat.md/season-workflows.md`,
  `lat.md/cli-commands.md` — read for the public tool surface, observation,
  phase control and evidence contracts.
- `README.md` — read for the benchmark's 365-day / seed model.
- Boundary check: only non-test `lat.md` documents were read; `plans/`,
  `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not used.

## Reference artifact

`docs/reference/scripted-year-baseline.json` (schemaVersion 2, seed 1) is the
committed seed-1 365-day baseline. It records outcome/NAV/finalHash for seeds
1–3 plus mechanic scenarios. It contains no automation rule or execution
fields. Its `lensCounterfactuals` includes `storm-outage-automation-farmer`,
but that lens is a power-availability NAV counterfactual
(`src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens`) that
injects one unbound `auto_feeder` asset and no rule. The scripted driver
(`src/farmbench/runner/scripted-day-loop.ts`) has no
`set_automation`/`buy_automation` call. The artifact therefore does **not**
evidence the Night automation loop; F9 records the gap.

## Tests (ambient state)

Ran the closest tests for this surface:

```
bun test tests/unit/engine/automation-rules.test.ts \
         tests/unit/engine/costed-automation.test.ts \
         tests/unit/engine/automation-effects-model.test.ts \
         tests/unit/engine/p2-capacity-night-controls.test.ts
```

Result: 29 pass, 8 fail. The failures are pre-existing in the current tree
(this audit modified no `src/` code): the `costed-automation` tests call
`buyAutomationAsset(state, 'auto_feeder', undefined, ...)` and now hit the
`linkedId` validation, and the `p2-capacity-night-controls` power test omits
the `generator_auto_transfer` switch that `generatorUsable` now requires. They
are recorded here because an agent running `bun test` on this surface will see
red; they are not caused by the Night ordering code.

## Limitations

- **No live 365-day dispatcher year.** A full year of real dispatcher ticks is
  ~10 s+ per simulated day in this environment. The longest live probe here is
  a 5-day fixed-seed walk (`probe-night-passes-multiday.seed1`), backed by an
  hourly capital probe, a day-365 Night boundary probe, and source verification.
- The fixed-seed probes use the public dispatcher for all tool calls. The
  dispatch-order probe is a fixture for the operator-only
  `autoActivateIrrigationEnabled` flag and injects a pivot machine; the
  year-boundary probe stages the clock at tick 1459. Those fixtures are marked
  in the probe file headers.
- No provider/model session was run (no live model provider was authorized).
