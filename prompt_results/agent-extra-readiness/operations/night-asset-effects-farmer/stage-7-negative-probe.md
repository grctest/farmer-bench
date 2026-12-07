# Stage 7 - Negative probe

Cut power or let service lapse; does the effect stop and wear avoid double-charge?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | `report_grid_outage` / `refuel_generator` / `service_automation`. |
| Registration/availability | All registered (`src/farmbench/tools/registry/operations.ts:707-731`, `780-789`). |
| Handler | Power false -> rule branches emit `power_unavailable` and `continue` without calling `executeAutomationAsset`; asset loop does the same (`src/farmbench/engine/automation.ts:580-605`, `704-719`, `758-773`). Condition 0 -> `assetForRule` returns undefined; `boundAssetIdsForRules` omits it (`src/farmbench/engine/automation-assets.ts:313-353`). |
| Engine mutation | No effect and no wear on either skip. |
| Scheduler/Night caller | Night loop. |
| Persisted state/invariants | `wornAssets` is per-pass; no wear written on skip. |
| Observation/alert | `POWER_UNAVAILABLE` / `AUTOMATION_RULE_ADVISORY` notices. |
| Ledger/NAV | No ledger entry on skip. |
| Source symbol | `src/farmbench/engine/automation.ts#runNightAutomations`; `src/farmbench/engine/automation-assets.ts#assetForRule`. |
| Evidence class | source-verified; runtime not re-probed. |

## Trace

Source arithmetic shows both negatives hold. With power unavailable, `executeAutomationAsset` is never reached, so `useAutomationAsset` cannot decrement condition. With condition at zero, the asset is not resolved for a rule and is not in the bound set, so no effect executes. Restoring power/service re-enables exactly one execution in the next Night. The probe was not run at runtime (no dispatcher run authorized).

This stage is functional.
