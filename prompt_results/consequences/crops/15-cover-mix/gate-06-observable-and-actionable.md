# Gate 6 — Observable and actionable

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `get_intercrop_status` (read-only), `get_field_status` cover view, `get_intercrop_status` alerts |
| Handler | `intercropAlerts` (`src/farmbench/engine/intercropping.ts`); cover view in `src/farmbench/engine/observe-views.ts` (`coverMix: { forageKgHa, stage, nextTool: 'terminate_crop', serviceCreditCents, terminationWindow }`) |
| What is disclosed | Stand still standing (`low`, enablingTool `terminate_intercrop`); below 800 kg/ha graze floor (`medium`, `get_intercrop_status`); grazeable cover with no herd (`medium`, `buy_livestock`) |
| What is missing | No seed-set alert, no frost/hardiness alert (cover hardiness is −8 °C in `src/farmbench/engine/crop-kill-gates.ts#hardinessThresholdC`), no termination-deadline severity escalation, no per-field expected service credit in the alert payload |
| Enabling tool integrity | For a whole-field cover stand with no intercrop seam, the alert's `enablingTool: 'terminate_intercrop'` is wrong: `terminate_intercrop` returns `ENABLING_TOOL_REQUIRED` pointing at `terminate_crop` (CM-06) |
| Exact source symbol | `intercropAlerts`, `coverMixStageForStand` |
| Evidence class | source-verified |

The observation layer discloses biomass and the next tool before the window closes, but it does not warn of seed set, frost or a missed termination deadline, and one enabling tool is mislabelled.
