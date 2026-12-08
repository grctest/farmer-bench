# Verification - ventilation controller

## Method

Source-first audit of the current tree. Verified in this session:

- Profile: 1,800,000c / 120,000c / 4 kW / 0.75 h saved / 0.25 h hands / min 40 head / rule `frost_heater` (`src/farmbench/engine/automation-profiles.ts`).
- `applyAutomationEffect` case `ventilation_controller` -> `autoVentilation`: non-range herds get `healthPct = min(100, healthPct + 0.5)` and a notice; no temperature, humidity, airflow or density input (`automation-effects.ts`).
- Purchase gates, Night advisory/power paths, wear/service, load and observation are shared with the audited automation framework.
- `frost_heater` is a valid rule kind (`state/advanced-systems-state.ts`).

## Not verified

- Any runtime execution or economic outcome (no probe).
- Asset resale. (Superseded: resale re-verified from source in the enhancement pass below.)
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-verified in place against the current tree; no runtime probe was run and the dispatcher was not exercised (runtime not re-probed). Fixed setup for any future runtime check: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

Re-verified (source-verified):

- Profile and price: `AUTOMATION_ASSET_PROFILES.ventilation_controller` still reads 1,800,000c / 120,000c / 4 kW / 0.75 h / 0.25 h / min 40 head / `frost_heater` (`automation-profiles.ts:102-112`).
- Effect: `autoVentilation` still only raises `healthPct` by 0.5 for non-range herds (`automation-effects.ts:327-357`).
- Night path: enabled non-irrigation rules execute the serviced, powered, rule-bound asset; no asset -> `no_execution_seam` + advisory; no power -> `power_unavailable` (`automation.ts:682-739`; wear at `185-219` via `useAutomationAsset`, `automation-assets.ts:246-269`).
- Power: 4 kW flows from the profile into `automationLoadKw`; `automationLoadWithinBackup` compares `generatorKw` while the grid is down (`automation-assets.ts:278-293`).
- Observation: `get_automation_status` reports condition/service/load (`operations.ts:736-779`); `get_power_status` reports generator capacity, fuel, low-reserve alert and last Night executions (`operations.ts:822-889`). Stage 6's "power status reports load" was corrected: load is reported by `get_automation_status`.
- NAV: automation capital is priced once by `scoring.ts#automationCapitalCents` (condition-scaled, `scoring.ts:220-231`); resale exists as `sellAutomationAsset` (`automation-assets.ts:505-572`) and the `sell_automation` tool (`operations.ts:685-705`), so stage 9's "resale not traced" is stale.
- Failure modes: duplicate purchase is refused as `ALREADY_INSTALLED` and surfaced as `PRECONDITION_FAILED` with `enablingTool: get_automation_status` (`automation-assets.ts:161-168`, `operations.ts:649-678`); stage 10 now lists it.
- New: condition wear on a zero-effect night (`NEW-01`) and the missing advisory enabling-tool mapping (`NEW-02`).

Queries/reads used: `read` of `automation-effects.ts`, `automation-profiles.ts`, `automation-assets.ts:60-680`, `automation.ts:100-812`, `advanced-systems-state.ts:340-400`, `invariants-advanced-systems.ts:160-204`, `livestock-ration.ts:900-1040`, `livestock-tick.ts:250-294`, `registry-livestock-husbandry.ts:1170-1280`, `operations.ts:350-470,630-889`, `observe-alerts.ts:1000-1035,3220-3434`, `observe-views.ts:3400-3530`, `scoring.ts:185-254,520-680`; `grep` for `heatFactorForHerd|heatIntakeFactor`, `healthPct`, `ventilationAirflowHours`, `AUTOMATION_RULE_ADVISORY|POWER_UNAVAILABLE`, `NOTICE_ENABLING_TOOL|noticeEnablingTool`, `AUTOMATION_RULE_KINDS|frost_heater`.

Evidence-class summary: all enhancement claims are source-verified; none are runtime-probed or committed-artifact. No claim of runtime success is made.

Could not re-verify: runtime herd-health/thermal response, economic viability, and whether a heatwave actually arrives inside a 365-day run (no probe authorised).
