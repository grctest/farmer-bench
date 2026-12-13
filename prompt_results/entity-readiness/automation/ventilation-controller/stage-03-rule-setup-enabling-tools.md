# Stage 3 - Rule setup and enabling tools

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `frost_heater` is a valid rule kind | Pass | source-verified | `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (374-381); `set_automation` validates it (`tools/registry/operations.ts:415-421`) |
| Binds the controller | Pass | source-verified | `automation-assets.ts#assetForRule` (372-396) matches profile `ruleKind: 'frost_heater'`; `#boundAssetIdsForRules` (405-421) |
| Unbound rule is intent | Pass | source-verified | `automation.ts:694-711` (`no_execution_seam` + `AUTOMATION_RULE_ADVISORY`, `applied:false`) |
| Exact enabling tool | Partial | source-verified | no `enablingTool` field (702-710); message conflates buy/service |
| Rule is frost-gated | **Fail** | source-verified | the effect (`automation-effects.ts#autoVentilation`, 369-400) reads no weather/frost/thermal state; see VC-M1 |
| `assetId` discoverable | **Fail** | source-verified | read at `operations.ts:462`, hidden from the provider schema (VC-M4) |

## Defect

**VC-M1 (Medium).** `frost_heater` is advertised as a frost rule but the Night path never checks frost, temperature or `thermallyStressed`. Fix: gate `autoVentilation` on the frost/thermal seam (e.g. `isEventActive(state.events,'frost',clock.ticks)` or a published cold threshold) or rename and document the rule as a general ventilation rule. Positive regression: a warm Night does not execute (no wear, no health change) and a frost Night does. Negative regression: a confined herd below 100 health still gains 0.5 on an executed Night.
