# Findings and fixes - robotic milker (`robotic_milker`)

Source-only audit. No runtime probe, no fixed-seed run. Severity counts: **Critical 0 / High 0 / Medium 5 / Low 7**.

## RM-M1 (Medium) - The milker stamps non-productive herds and always counts as applied

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-effects.ts#autoMilking` (297-336), stamp at 315-328; `src/farmbench/engine/automation.ts#executeAutomationAsset` `didWork` (188-222).
- Why: every dairy herd is stamped, including dry cows (`dairyDryOffDue`) and head 0; the `map` always builds a new state, so `effect.state !== state` is true and the asset wears even when no milking is possible. This is the current form of RM-03.
- Fix: scope to `head > 0` and not dry, and return the input state when no herd changed (mirror `autoVentilation`, 388-390).
- Positive regression: a dry or zero-head herd is untouched and condition is unchanged.
- Negative regression: a lactating herd still gets `missedMilkings: 0` and full yield.

## RM-M2 (Medium) - Service re-bills the full annual maintenance per wear cycle

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (530-571), cost 539-540; annual charge `#chargeAutomationAnnualMaintenance` (469-527).
- Why: one wear point per working Night means ~3.65 repairs/year at 900,000 each plus the 900,000 annual charge: ~4.19M/year against the advertised 900,000/year.
- Fix: pro-rate the repair to condition restored or fold one repair into the annual fee.
- Positive regression: two repairs in one year cost less than 2x the annual fee while the annual charge posts once.
- Negative regression: a worn milker repaired once is back to 100 and the year stamp still blocks a second annual charge.

## RM-M3 (Medium) - Labour saving credited and upkeep charged for worn or unbound assets

- Evidence class: source-verified.
- Where: `automation-assets.ts#automationLabourHoursForState` (431-459); `automation.ts#chargeAutomationLabourNight` (231-274); `scheduler/capacity.ts#overheadReserveHoursForState` (533-565).
- Why: a worn or rule-unbound milker still returns 4 h saved / 1.5 h required, reducing the reserve by 2.5 h while charging 2,700 c/night.
- Fix: filter to `conditionPct > 0` and `boundAssetIdsForRules(state)` for both the credit and the charge.
- Positive regression: worn/unbound -> `netHoursSavedPerDay: 0`, no upkeep posting, reserve unchanged.
- Negative regression: serviced, bound milker -> 4/1.5 h and reserve reduced by 2.5 h.

## RM-M4 (Medium) - Provider schemas hide handler arguments

- Evidence class: source-verified.
- Where: `buy_automation` reads `linkedId` (`operations.ts:688`); `set_automation` reads `assetId` (`operations.ts:462`); `mutationToolArgKeys` (`registry.ts:347-368`) drops both from the provider schema.
- Why: linking a robot to one dairy herd and binding a rule to one asset are not discoverable; the keys are only accepted by the broad validation schema.
- Fix: name both in the tool descriptions or hand-write the schemas; add `reason`/`enablingTool` to the purchase rejection.
- Positive regression: `exportToolSchemas()` contains `linkedId` for `buy_automation` and `assetId` for `set_automation`.
- Negative regression: an invalid purchase still posts nothing.

## RM-M5 (Medium) - `report_grid_outage` advertises/reads arguments the boundary rejects

- Evidence class: source-verified.
- Where: `operations.ts:834-871`; `power-system.ts#reportGridOutage` (248-327); `registry.ts#validationSchemaFor` (242-261).
- Why: `cause` and `extend` are not in the closed validation key set and `days` is filtered out of the provider schema, so `extend=true` can never be used.
- Fix: declare the keys (or an explicit schema) or remove the dead reads and the advertised sentence.
- Positive regression: `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger remaining count.
- Negative regression: `{days:0}` is refused without state change.

## Low findings

| ID | Finding | Where | Fix | Positive / negative regression |
|---|---|---|---|---|
| RM-L1 | Unlinked milker stamps every dairy herd and no tool explains the scope | `automation-effects.ts:81-90,309-313` | Document the scope or require `linkedId` | Scope shown in status / linked milker still scoped |
| RM-L2 | Collect gate treats the robot as a parlor substitute without power, while Night requires power but not condition | `registry-livestock.ts:1285`; `automation.ts:688-728` | One predicate for both gates | Unpowered robot refuses collect / powered robot allows it |
| RM-L3 | Advisory has no `enablingTool` and conflates buy/service | `automation.ts:702-710` | Attach the tool, distinguish worn from herd mismatch | Advisory names a tool / valid binding executes |
| RM-L4 | Worn-out notice maps to `buy_automation` (refused as duplicate) | `observe-alerts.ts:3811` | Map to `service_automation` | Worn notice resolves to service |
| RM-L5 | Sale leaves the bound rule pointing at a removed asset | `automation-assets.ts:573-640` | Cancel/disable rules on sale | No repeated advisory after sale |
| RM-L6 | Engine service lacks the 100%-condition guard | `automation-assets.ts:530-571` vs `operations.ts:758-764` | Move the guard into the engine | Direct call at 100% refuses / worn repairs |
| RM-L7 | `get_automation_status` omits last execution | `operations.ts:779-829` vs 929-930 | Publish `lastAutomationNight` | Advisory Night visible in status |

## Prior caveats checked

- **RM-01** (no `set_milking` rule authority): **resolved**. `AUTOMATION_RULE_KINDS` includes it (`advanced-systems-state.ts:374-381`), `set_automation` validates it (`operations.ts:415-421`) and `runNightAutomations` executes it (`automation.ts:685-747`).
- **RM-02** (effect is a stamp, not a milk-production change): **confirmed as a documented limitation, not an overclaim**. The tool says stamp-only (`operations.ts:806-810`); the stamp feeds `missedMilkingFactor` and mastitis risk (`livestock-tick.ts:1027-1044`; `livestock-tick-helpers.ts:525`).
- **RM-03** (`applied` counts no-ops): **reproduced** as RM-M1.
