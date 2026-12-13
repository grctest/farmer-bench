# Findings and fixes - ventilation controller (`ventilation_controller`)

Source-only audit. No runtime probe, no fixed-seed run. Severity counts: **Critical 0 / High 0 / Medium 5 / Low 6**.

## VC-M1 (Medium) - The `frost_heater` rule is not frost-gated

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-effects.ts#autoVentilation` (369-400); Night path `src/farmbench/engine/automation.ts:685-747`; rule kind from `src/farmbench/engine/automation-profiles.ts:111`.
- Why: the effect never reads weather, frost events, temperature or `thermallyStressed`. It is a flat +0.5 health drip for every confined herd below 100 health, every Night of the year. The advertised frost-heater capability is not represented.
- Fix: gate the effect on the published frost/thermal seam (e.g. `isEventActive(state.events,'frost',clock.ticks)` or a cold threshold) and pass the clock/weather into `autoVentilation`, or rename the rule to a general ventilation rule and document it.
- Positive regression: a warm Night executes nothing (no wear, no health change); a frost Night executes.
- Negative regression: a confined herd below 100 health still gains 0.5 on an executed Night, and a herd at 100 still causes no wear.

## VC-M2 (Medium) - Service re-bills the full annual maintenance per wear cycle

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (530-571), cost 539-540; annual charge (469-527).
- Why: ~100 wear nights per cycle -> up to ~3.65 repairs/yr at 120,000 plus the 120,000 annual charge, against the advertised 120,000/yr.
- Fix: pro-rate the repair to condition restored or fold one repair into the annual fee.
- Positive regression: two repairs in one year cost less than 2x the annual fee while the annual charge posts once.
- Negative regression: a worn controller repaired once is at 100 and the year stamp blocks a second annual charge.

## VC-M3 (Medium) - Labour saving credited and upkeep charged for worn or unbound assets

- Evidence class: source-verified.
- Where: `automation-assets.ts#automationLabourHoursForState` (431-459); `automation.ts#chargeAutomationLabourNight` (231-274); `scheduler/capacity.ts#overheadReserveHoursForState` (533-565).
- Why: a worn or rule-unbound controller still yields 0.75 h saved / 0.25 h required, reducing the reserve while charging 450 c/night.
- Fix: filter to `conditionPct > 0` and `boundAssetIdsForRules(state)` for both credit and charge.
- Positive regression: worn/unbound -> `netHoursSavedPerDay: 0`, no upkeep posting, reserve unchanged.
- Negative regression: serviced, bound controller -> 0.75/0.25 h and reserve reduced by 0.5 h.

## VC-M4 (Medium) - Provider schemas hide handler arguments

- Evidence class: source-verified.
- Where: `buy_automation` reads `linkedId` (`tools/registry/operations.ts:688`); `set_automation` reads `assetId` (462); `mutationToolArgKeys` (`tools/registry.ts:347-368`) drops both from the provider schema.
- Why: linking and exact asset binding are not discoverable; both are accepted by the broad validation schema only.
- Fix: name the keys in the descriptions or hand-write the schemas; add `reason`/`enablingTool` to the purchase rejection.
- Positive regression: `exportToolSchemas()` contains `linkedId` for `buy_automation` and `assetId` for `set_automation`.
- Negative regression: an invalid purchase still posts nothing.

## VC-M5 (Medium) - `report_grid_outage` advertises/reads arguments the boundary rejects

- Evidence class: source-verified.
- Where: `operations.ts:834-871`; `power-system.ts#reportGridOutage` (248-327); `registry.ts#validationSchemaFor` (242-261).
- Why: `cause`/`extend` are not in the closed validation key set and `days` is filtered from the provider schema, so `extend=true` is unreachable.
- Fix: declare the keys (or an explicit schema) or delete the dead reads and the advertised sentence.
- Positive regression: `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count.
- Negative regression: `{days:0}` is refused without state change.

## Low findings

| ID | Finding | Where | Fix | Positive / negative regression |
|---|---|---|---|---|
| VC-L1 | `get_automation_status` omits last execution | `operations.ts:779-829` vs 929-930 | Publish `lastAutomationNight` | Advisory Night visible / successful Night shows wear |
| VC-L2 | No note when no confined herd needs health | `automation-effects.ts:388-390` | Emit a no-op note with a tool | No-op note appears / healthy herd unchanged |
| VC-L3 | Advisory has no `enablingTool` and conflates buy/service | `automation.ts:702-710` | Attach the tool, distinguish worn from mismatch | Advisory names a tool / valid binding executes |
| VC-L4 | Sale leaves the bound rule pointing at a removed asset | `automation-assets.ts:573-640` | Cancel/disable rules on sale | No repeated advisory after sale |
| VC-L5 | Engine service lacks the 100%-condition guard | `automation-assets.ts:530-571` vs `operations.ts:758-764` | Move the guard into the engine | Direct call at 100% refuses / worn repairs |
| VC-L6 | Worn-out notice maps to `buy_automation` (refused as duplicate) | `observe-alerts.ts:3811` | Map to `service_automation` | Worn notice resolves to service |

## Previously noted items checked

- A-F1 (`generatedKwh` in the power schema): `get_power_status` has an explicit schema including it (`operations.ts:883-885`); resolved.
- A-F2 (worn-out alert tool): the condition alert names `service_automation` (`automation-assets.ts:814,823`); the separate notice-code map still says `buy_automation` (VC-L6).
- A-F3 (no resale): resolved by `sell_automation` (`operations.ts:721-741`).
- The "test-only callers" suspicion is refuted (stage 9).
