# Stage 11 — Failure modes and recovery (`ventilation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Rejection | Exact source symbol | Evidence class |
| --- | --- | --- |
| SCALE_NOT_MET / RECORD_CAP_EXCEEDED / INSUFFICIENT_FUNDS | `automation-assets.ts#buyAutomationAsset` (162–170) | source-verified |
| ALREADY_INSTALLED (duplicate) | `#buyAutomationAsset` (154–161), tool map (881–893) | source-verified |
| UNKNOWN_PRODUCT / UNKNOWN_ID / VALIDATION_ERROR | `operations.ts` (862–863, 441–443, 379–384) | source-verified |
| no_execution_seam / power_unavailable | `automation.ts` (531–562) | source-verified |
| Worn asset stops executing | `#assetForRule` (304) | source-verified |

## Complete trace

- Each rejection returns the unchanged state with a specific code; no branch posts cash or mints inventory before all gates pass.
- Duplicate purchase is refused by `ALREADY_INSTALLED` (tool exposes `PRECONDITION_FAILED` + `reason` + `enablingTool:'get_automation_status'`) rather than minting a second asset or generator install.
- Advisory rule, no power and worn condition each produce a notice naming a concrete next tool (`buy_automation`, `service_automation`, `refuel_generator`, `report_grid_outage`).
- A failed Night execution is recorded in `executions` with a reason and a bounded notice; the used-asset wear happens only for real work.
- **Evidence:** source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 11 — Failure modes and recovery (`ventilation_controller`)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
