# Verification

Re-verification on 2026-12-28 against the current `src/` and non-test `lat.md/` tree, with fixed-seed
(`seed 1`) dispatcher probes.

Evidence classes: `source-verified` (file + symbol + wiring read in the current tree),
`runtime-probed` (real `createRun` → `createSession` → `invokeTool` execution), and `test-observed`
(existing test suite result).

## Source symbol anchors

| Anchor | File | Symbol | Occurrences (files in `src/`) |
|---|---|---|---|
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | 12 |
| `src/farmbench/engine/power-system.ts#reportGridOutage` | yes | yes | 3 |
| `src/farmbench/engine/power-system.ts#advancePowerNight` | yes | yes | 2 |
| `src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS` | yes | yes | 5 |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` | yes | yes | 3 |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L` | yes | yes | 3 |
| `src/farmbench/engine/automation.ts#runNightAutomations` | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#COMPOUND_DISASTER_CAMPAIGNS` | yes (re-export) | yes | 5 |
| `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` | yes | yes | 4 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 20 |
| `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` | yes | yes | 2 |

All anchors exist, are exported where expected, and have callers beyond their declaration.

## Cited source files

All prompt-cited files exist in the current tree:

- `src/farmbench/engine/power-system.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/weather.ts`
- `src/farmbench/engine/weather-compound-disasters.ts`
- `src/farmbench/engine/emergency-response.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/tools/registry/operations.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` → `#Farm utilities` | yes |
| `lat.md/weather.md` → `#Climate regimes`, `#Seed and rate authority` | yes |
| `lat.md/cli-and-operations.md` → `#Command surface` | yes |
| `lat.md/tool-domains.md` → `#Schema fallbacks` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/machinery-labor.md` → `#Automation and energy entities` | yes |
| `lat.md/spatial-realism.md` → power-availability-bucket paragraph | yes |
| `lat.md/runner-scripts.md` → `#Emergency response playbooks` | yes |

## Runtime probes

Tooling: `bun` (1.5.0) with `createRun({ seed: '1' })` from
`src/farmbench/engine/facade.ts`, `createSession`/`invokeTool` from
`src/farmbench/runner/dispatcher.ts`, and `advance_one_day`. Probe scripts were run from `/tmp`;
they were not added to this report folder.

### Probe A — orientation, outage report, automation skip, generator, recovery, extend

```
get_power_status (initial)  -> OK power:null available:true
get_observation             -> OK infrastructure.power:null
report_grid_outage {days:3} -> OK outageDaysRemaining:3 powerAvailable:false
report_grid_outage {days:2} -> PRECONDITION_FAILED (ALREADY_OUT)
report_grid_outage {days:31}-> VALIDATION_ERROR (schema max 30)
set_automation {ruleType:"irrigation_timer", fieldId:"F-001", triggerPct:100}
advance_one_day
  lastAutomationNight: [{ruleId:"AUTO-IRR", applied:false, reason:"power_unavailable"}]
  notice IRRIGATION_POWER_UNAVAILABLE emitted; no work order
buy_automation {kind:"generator_auto_transfer"} -> OK
  power: {gridUp:false, generatorKw:20, generatorFuelL:200, autoTransfer:true}
get_power_status -> available:true
advance_one_day -> generatorFuelL 200->199, outageDaysRemaining 3->1, cost 135c
advance_one_day -> gridUp:true, lastOutage {cause:unspecified, nights:2, fuel:2L, cost:270c}
report_grid_outage {days:30} -> OK
report_grid_outage {days:30, extend:true} x3 -> all OK, remaining stays 30
```

### Probe B — compound campaign + playbook

```
get_disaster_campaign -> active:false, 5 campaigns
arm_disaster_campaign {campaignId:"derecho_recovery", startDay:1} -> OK, cost 250000
advance_one_day
  events: derecho (high), power_outage (high), both campaignId=derecho_recovery
  power: {gridUp:false, cause:"derecho", outageDaysRemaining:3}
  notices: STORM_GRID_OUTAGE, EVENT_POWER_OUTAGE, INCIDENT_POWER_OUTAGE(_OPENED)
open_incident {kind:"power_outage"} -> OK incidentId, remainingActions [start_generator, check_cold_chain]
respond_to_incident {action:"start_generator"} -> OK responseBasis:"ADVISORY_ONLY"
  power state unchanged: gridUp:false, generatorFuelL:198, generatorKw:20, autoTransfer:true
```

Also: `createRun({ seed:'1', disasterCampaign:{campaignId:'derecho_recovery', startDay:1} })`
throws `RangeError: cannot arm disaster campaign: CAMPAIGN_ALREADY_ARMED`.

### Probe C — observation surface and recovery

```
buy_automation {kind:"security_camera"} -> OK
report_grid_outage {days:3}
get_observation
  infrastructure.power: gridUp:false, outageDaysRemaining:3, maxOutageDays:30,
    pausedAutomation:[{assetId:"AUTO-ASSET-1", kind:"security_camera", loadKw:0.5,
      reason:"power_unavailable"}],
    criticalLoads:[{assetId:"AUTO-ASSET-1", powered:false, ruleBound:false}]
  alerts: power:outage (high, enablingTool get_power_status)
set_automation irrigation_timer; report_grid_outage {days:1}; advance_one_day -> skip;
advance_one_day -> rule applied:true, WO-AUTO-AUTO-IRR-0-2 proposed (no pivot on F-001)
```

### Probe D — NAV bucket opt-in

```
createRun({seed:'1', enablePowerAvailabilityBucket:true}) + generator + report_grid_outage {days:3}
extendedSystems.power.availabilityFactor === undefined      (option not forwarded by createRun)
createRun({seed:'1', runConfig:{enablePowerAvailabilityBucket:true}}) + generator + report {days:3}
availabilityFactor === 1 during backed outage
after 3 days recovery: availabilityFactor === 1
```

## Existing test result

```
bun test tests/unit/w3-power.test.ts tests/unit/r45-agent3-power-seam.test.ts \
  tests/unit/engine/enh-power-continuity.test.ts
16 pass, 1 fail
(fail) power continuity > an outage pauses exactly the power-gated automation
  tests/unit/engine/enh-power-continuity.test.ts:289 — expected pausedAutomation
  entries without the current `reason: "power_unavailable"` field
```

## Summary

- Prompt source anchors checked: 11; missing: 0; unexported: 0; zero-caller: 0.
- lat.md references unresolved: 0.
- Runtime probes executed: 4 scripts (A–D) plus the existing-test run.
- Findings recorded: 3 High, 4 Medium, 3 Low (see `findings-and-fixes.md`).
- No `src/`, test, catalog, config or `lat.md/` files were modified.

## Implementation verification (2026-12-30)

Targeted checks only (per operator directive; full suites were not run).

### Targeted unit tests

```
bun test tests/unit/engine/enh-power-continuity.test.ts
  8 pass, 0 fail

bun test tests/unit/w3-power.test.ts
  6 pass, 0 fail

bun test tests/unit/engine/power-seam-view.test.ts
  2 pass, 0 fail

bun test tests/unit/r45-agent3-power-seam.test.ts
  3 pass, 0 fail

bun test tests/unit/engine/emergency-response.test.ts
  5 pass, 1 fail — pre-existing dispatcher assertion expecting UNKNOWN_ID got NOT_FOUND for
  open_incident {kind:'dragon'}; unrelated to the power/playbook changes.

bun test tests/unit/engine/compound-disaster-implementation.test.ts
  11 pass, 0 fail

bun test tests/unit/engine/w8-environmental-readiness.test.ts
  all pass

bun test tests/unit/energy-fixes-export.test.ts
  5 pass, 1 fail — pre-existing F-02 expectation that a grid-down quote still reports
  8,000c credit (quote returns 0 while gridDown); not changed by this remediation.
```

### Fixed-seed dispatcher/engine probe (`/tmp/probe-storm2.ts`)

```
F-01 bucket forwarded: true
initial seam/assumed: false true  continuity { availabilityFactor: 1, ... maxOutageDaysPerYear: 60 }
report: OK 2  annualOutage { availabilityFactor: 0, outageDaysUsedYear: 2, ... }
extend refused: PRECONDITION_FAILED NO_ACTIVE_STORM
after unbacked outage gridUp/factor: true 0  { unserved: 2, total: 2 }
mid install nights preserved: 1 remaining 2
budget report 1 ok; budget report 2 ok; budget report 3 ANNUAL_OUTAGE_LIMIT
disasterCampaign createRun OK: { campaignId: derecho_recovery, startDay: 1 }
```

### Formatting

`bunx biome check` on the touched files reported only pre-existing lint/format items in untouched
regions (no new diagnostics from the changes; the one new format item in `power-system.ts` was fixed).
