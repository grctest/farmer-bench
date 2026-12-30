# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/44-storm-outage-automation-farmer.md`.

Method: static source verification plus fixed-seed (`seed 1`) dispatcher probes over the public
tool surface. Evidence classes: `source-verified`, `runtime-probed`, `test-observed`.

The remediation-inventory item "campaign power-outage step now cuts the grid" is confirmed resolved:
arming `derecho_recovery` at day 1 produced a real `gridUp: false` outage with `cause: "derecho"`
(`runtime-probed`, `events.ts#GRID_OUTAGE_EVENT_IDS` / `createEventSystem`).

Severity order below: 3 High, 4 Medium, 3 Low.

---

## F-01 [High] Power-continuity profit bucket is unreachable from `createRun` and is a terminal-state proxy

**Evidence:** `runtime-probed` + `source-verified`.

- `CreateRunOptions` extends `RunConfigSelection`, which declares
  `enablePowerAvailabilityBucket`, but `src/farmbench/engine/facade.ts#createRun` (line 146) forwards
  only a hard-coded subset of options into `resolveRunConfig`; `enablePowerAvailabilityBucket` is
  not in that list. Probe: `createRun({ seed: '1', enablePowerAvailabilityBucket: true })` left
  `extendedSystems.power.availabilityFactor` undefined through a 3-day outage; only an explicit
  `runConfig: { enablePowerAvailabilityBucket: true }` set it.
- Even when forced on, `src/farmbench/engine/power-system.ts#derivePowerAvailabilityFactor` reads
  the current `gridUp`/fuel/remaining-days state: with a healthy generator a backed outage yields
  `1` (coverage 1 × endurance 1), and recovery overwrites it back to 1. So an outage earlier in the
  year leaves no terminal mark in `environmentalQualityBreakdown(...).powerContinuityCents`
  (`src/farmbench/engine/scoring.ts`).
- Default runs have no continuity bucket at all; an unhandled outage is penalized only by skipped
  automation and (if a generator exists) fuel.

**Fix:**

1. In `src/farmbench/engine/facade.ts#createRun`, add the missing forwarding next to the other
   feature flags:
   `...(options.enablePowerAvailabilityBucket === true ? { enablePowerAvailabilityBucket: true } : {})`.
2. In `src/farmbench/engine/power-system.ts#PowerState` add yearly cumulative counters
   (`outageDaysUnservedYear`, `outageDaysTotalYear`, `outageYearIndex`) updated in
   `advancePowerNight`/`reportGridOutage`, and have `derivePowerAvailabilityFactor` (or
   `scoring.ts#environmentalQualityBreakdown`) price the yearly ratio rather than the current tick.
3. Publish the resulting annual continuity figure in `get_power_status` and `get_observation`
   `infrastructure.power` so the agent can see the metric it is being scored on.

---

## F-02 [High] `report_grid_outage extend` is caller-controlled and unbounded across the year

**Evidence:** `runtime-probed`.

- `reportGridOutage` (`src/farmbench/engine/power-system.ts:281`) bounds one call to
  `MAX_OUTAGE_DAYS = 30`, and `extend` clamps `outageDaysRemaining` to `min(30, max(prior, days))`.
  Probe: `report_grid_outage {days: 30}` followed by three `{days: 30, extend: true}` calls all
  returned `OK` with `outageDaysRemaining: 30`; the grid stayed down.
- Nothing ties an outage to an event or incident: `cause` is an arbitrary caller string (unknown
  values become `unclassified`), and once an outage ends the agent may immediately open another.
  A storm-continuity benchmark can therefore be gamed by calling the reporting tool every 30 days
  (or self-sabotaged).
- `report_grid_outage` is phase `*` in `src/farmbench/tools/registry/operations.ts` (order 79), so
  an outage can be started mid-day with no storm present.

**Fix:**

- In `reportGridOutage` and the `report_grid_outage` handler:
  - Persist a per-year budget (e.g. `outageDaysUsedYear`, `outageYearIndex`) and refuse reports that
    exceed a published annual cap; reset on year rollover.
  - Require `extend: true` to be backed by an active storm event in `state.events`
    (`STORM_OUTAGE_EVENT_IDS`) or an open `power_outage` incident; otherwise return
    `PRECONDITION_FAILED` with a reason.
  - When an event is active, derive `cause` from the event id; keep caller-supplied causes only for
    explicit operator simulation and mark them `simulated: true`.

---

## F-03 [High] `power_outage` incident playbook actions are advisory-only

**Evidence:** `runtime-probed` + `source-verified`.

- `INCIDENT_PLAYBOOKS.power_outage` (`src/farmbench/engine/emergency-response.ts:88`) lists
  `start_generator` (1,800c) and `check_cold_chain` (1,400c). Probe:
  `open_incident {kind: "power_outage"}` then `respond_to_incident {action: "start_generator"}`
  returned `OK` with `responseBasis: "ADVISORY_ONLY"`, charged cash, and left the power state
  unchanged (`gridUp: false`, `generatorFuelL: 198`, `generatorKw: 20`, `autoTransfer: true`).
- `applyPlaybookAssetEffect` (`src/farmbench/engine/emergency-response.ts:191`) branches only for
  `replant_squeeze` and `flood`; there is no `power_outage` branch. Starting a generator never
  installs capacity, adds fuel, enables auto-transfer, or clears an outage.

**Fix:**

- Add a `kind === 'power_outage'` branch in `applyPlaybookAssetEffect`:
  - `start_generator`: if the farm has a healthy generator (`generatorKw > 0`, `generatorFuelL > 0`
    or a healthy infrastructure generator), set `autoTransfer: true` (and/or a `generatorRunning`
    flag consulted by `powerAvailable`) and return the bucket-applied state; if no usable source
    exists, return an error code naming `buy_automation`/`refuel_generator` so
    `respondToIncident` refuses to charge for a no-op.
  - `check_cold_chain`: stamp a cold-chain protection window on `state.extendedSystems.herdWork`.
- Add the playbook half to the `power_outage` incident test if present.

---

## F-04 [Medium] `createRun({ disasterCampaign })` throws `CAMPAIGN_ALREADY_ARMED`

**Evidence:** `runtime-probed`.

- `resolveRunConfig` writes `activeDisasterCampaign` into state, then
  `src/farmbench/engine/facade.ts#createRun` (lines 210–216) calls
  `armDisasterCampaign(state, ...)` again; it returns `CAMPAIGN_ALREADY_ARMED` and `createRun`
  throws `RangeError`. Probe: `createRun({ seed: '1', disasterCampaign: {campaignId:
  'derecho_recovery', startDay: 1} })` throws.
- The campaign is still reachable through the paid 250,000c `arm_disaster_campaign` tool, but the
  documented run-config path is broken.

**Fix:**

- In `facade.ts#createRun`, arm only when the starting state has no campaign:
  `if (config?.activeDisasterCampaign !== undefined && state.runConfig?.activeDisasterCampaign === undefined)`
  — or remove the duplicate arm once `resolveRunConfig` is the single authority.

---

## F-05 [Medium] Mid-outage generator installation drops the outage receipt counters

**Evidence:** `runtime-probed` + `source-verified`.

- `installGenerator` (`src/farmbench/engine/power-system.ts:571`) constructs a new `PowerState` that
  omits `outageNights`, `outageFuelUsedL`, `outageFuelCostCents` and `lastOutage`. In a 3-day probe
  outage with a generator bought on day 2, `lastOutage.nights` reported 2 instead of 3, and
  `outageNights` reset at purchase.
- `creditPowerExportMeter` (`power-system.ts:623`) has the same omission, so an export credit
  mid-outage also resets the receipt counters.

**Fix:**

- Build both objects from `...prior` and override only the changed fields (kw/fuel/autoTransfer or
  meter fields), preserving `outageNights`, `outageFuelUsedL`, `outageFuelCostCents` and `lastOutage`.

---

## F-06 [Medium] Existing power-continuity test fails on the new `pausedAutomation.reason` field

**Evidence:** `test-observed`.

- `bun test tests/unit/engine/enh-power-continuity.test.ts` fails at line ~289:
  `pausedAutomationAssetsForState` now returns `{assetId, kind, loadKw, reason: 'power_unavailable'}`
  while the expected literal in the test omits `reason`. 16 pass, 1 fail across the three power
  test files run.

**Fix:**

- Update the expectations in `tests/unit/engine/enh-power-continuity.test.ts` to include the
  `reason` field (not modified in this audit, per the no-test-edit instruction).

---

## F-07 [Medium] Irrigation continuity is proposal-only on the shipped 40-acre dryland farm

**Evidence:** `runtime-probed`.

- After an outage ends, the `irrigation_timer` rule resumes, but with no pivot on `F-001` it creates
  a proposed `irrigate_run` work order and reports
  `needs_activation: ... no free irrigation pivot machine is available for F-001`. The enabling
  tool is named, but the storm-continuity "never-dark" loop cannot water the field from the base
  state.

**Fix:**

- Either document the pivot prerequisite in the scenario/tool description (and list
  `buy_machine`/pivot configuration as the enabling step), or seed a pivot for the storm-continuity
  scenario. Do not silently auto-deliver water.

---

## F-08 [Low] `IRRIGATION_POWER_UNAVAILABLE` notice lacks an `enablingTool`

**Evidence:** `source-verified`.

- `appendAutomationNotice` in `src/farmbench/engine/automation.ts` is called for
  `IRRIGATION_POWER_UNAVAILABLE` without an enabling tool, while `POWER_UNAVAILABLE` carries
  `refuel_generator`; the alert-map (`observe-alerts.ts`) later maps it to `get_power_status`.

**Fix:** pass `'buy_automation'` or `'refuel_generator'` as the enabling tool for that notice.

---

## F-09 [Low] Power tool surface is missing from the tool catalog docs

**Evidence:** `source-verified`.

- `lat.md/tool-catalog.md` and `lat.md/tool-plumbing.md` do not name `get_power_status`,
  `report_grid_outage`, `refuel_generator`, `get_automation_status` or `buy_automation`; only the
  engine seam is described in `land-water.md` / `machinery-labor.md`.

**Fix:** add the power/automation operations group to `lat.md/tool-catalog.md` with the tool names
and their enabling-tool chain.

---

## F-10 [Low] Generator burn is sized to capacity, not load

**Evidence:** `source-verified`.

- `generatorBurnForNight(generatorKw)` burns 1 L/night for a 20 kW generator regardless of
  `installedAutomationLoadKw`, so a farm with no automation load still pays standby fuel during an
  outage.

**Fix:** scale burn by the covered load (with a small standby floor), or publish this policy
explicitly in `get_power_status` so agents can budget it.

---

## Notes

- Prior report contents were replaced: this run re-derives findings from the current tree and
  fresh fixed-seed probes.
- Tests, catalogs, config, `src/` and `lat.md/` were not modified.
- `prior/` and `probes/` were not created or modified (they do not exist in this folder).

---

## Implementation status

Implemented on 2026-12-30 and verified with targeted unit tests plus a fixed-seed dispatcher probe.

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/facade.ts#createRun`; `src/farmbench/engine/power-system.ts#PowerState`, `#derivePowerAvailabilityFactor`, `#powerContinuitySummary`, `#advancePowerNight`, `#reportGridOutage`; `src/farmbench/tools/registry/operations.ts#get_power_status`; `src/farmbench/engine/observe-views.ts` | Probe: `createRun({ enablePowerAvailabilityBucket: true })` forwards the flag, unbacked 2-night outage leaves `availabilityFactor: 0` after `gridUp: true`; `bun test tests/unit/engine/enh-power-continuity.test.ts` 8 pass; `bun test tests/unit/engine/power-seam-view.test.ts` 2 pass |
| F-02 | High | Implemented and verified | `src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS_PER_YEAR`, `#outageExtendBacked`, `#activeStormOutageEvent`, `#openPowerOutageIncident`, `#reportGridOutage`; `src/farmbench/tools/registry/operations.ts#report_grid_outage` | Probe: `extend: true` returns `PRECONDITION_FAILED / NO_ACTIVE_STORM`; repeated 30-day reports hit `ANNUAL_OUTAGE_LIMIT` at 60 days; `bun test tests/unit/w3-power.test.ts` 6 pass |
| F-03 | High | Implemented and verified | `src/farmbench/engine/emergency-response.ts#powerOutageGeneratorReadiness`, `#applyPlaybookAssetEffect`, `#respondToIncident`; `src/farmbench/engine/herd-work.ts#HerdWorkState`, `#checkVaccineFridge`; `src/farmbench/tools/registry/emergency-response.ts` | `bun test tests/unit/engine/emergency-response.test.ts`: `NO_GENERATOR_SOURCE` refusal + successful `start_generator` enabling auto-transfer; 5 pass (1 unrelated pre-existing dispatcher `NOT_FOUND` assertion fails) |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/facade.ts#createRun` | Probe: `createRun({ seed: '1', disasterCampaign: {campaignId: 'derecho_recovery', startDay: 1} })` resolves with `activeDisasterCampaign` instead of throwing |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/power-system.ts#installGenerator`, `#creditPowerExportMeter`, `#settlePowerExport` | Probe: buying a generator one night into a 3-day outage preserves `outageNights: 1` and `outageDaysRemaining: 2` |
| F-06 | Medium | Implemented and verified | `tests/unit/engine/enh-power-continuity.test.ts` | `bun test tests/unit/engine/enh-power-continuity.test.ts` 8 pass, 0 fail |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/automation.ts` activation reason; `lat.md/machinery-labor.md#Automation and energy entities` | `needs_activation` reason names `buy_machine` for a pivot; `bun test tests/unit/engine/enh-power-continuity.test.ts` and automation tests pass |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/automation.ts` `IRRIGATION_POWER_UNAVAILABLE` notice | Notice carries `enablingTool: 'buy_automation'`; `bun test tests/unit/r45-agent3-power-seam.test.ts` 3 pass |
| F-09 | Low | Implemented and verified | `lat.md/tool-catalog.md#Power and automation`; `lat.md/tool-plumbing.md#Machinery and operations tools` | Catalog section names `get_power_status`, `report_grid_outage`, `refuel_generator`, `get_automation_status`, `buy_automation`, `sell_automation`, `service_automation` |
| F-10 | Low | Implemented and verified | `src/farmbench/tools/registry/operations.ts#get_power_status` (`generatorBurn`) | Status publishes capacity-based burn policy (0.05 L/kW/night, 1 L standby floor) instead of hiding it |

Additional companion fix recorded with F-02/F-05: a campaign or storm `power_outage` step landing on an already-down grid now extends the running outage (`src/farmbench/engine/events.ts`).
