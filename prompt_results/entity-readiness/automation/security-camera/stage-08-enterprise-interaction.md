# Stage 8 - Interaction with the enterprise it serves

**Verdict: Partially functional.** The camera has no production enterprise to
serve: its downstream consequences are the theft settlement and the schedulable
labour budget. Both consume persisted camera state, and a worn or unpowered
camera is not silent (advisory / power notice / paused-automation row), but the
deterrence is not tied to the executed Night (SC-01) and the labour credit is
paid even when the camera is dead (SC-03).

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | No enterprise-scoped tool: `buy_automation` does not require a herd/field for a camera, and the camera effect accepts no target. `linkedId` is accepted but never read by the camera effect. | source-verified |
| Registration / availability predicate | The rule may carry `herdId`/`fieldId`, but for an unlinked camera they do not affect `assetForRule`. | source-verified |
| Handler | Downstream settlement: `src/farmbench/engine/finance/transfers-night.ts#theftNight`. Labour: `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState`. | source-verified |
| Engine mutation | `theftNight` posts the loss; the labour pass only changes the capacity budget. | source-verified |
| Scheduler / Night caller | Scheduler (automation, capacity) before Finance (theft) in the canonical order. | source-verified |
| Persisted state / invariants | `conditionPct` is the delta read downstream; no herd/field record is touched by the camera. | source-verified |
| Observation | `pausedAutomation` for power loss, `AUTOMATION_RULE_ADVISORY` for a worn/missing asset, `get_automation_status.security`. | source-verified |
| Ledger / NAV settlement | Theft loss and uncovered payable; no inventory or herd mutation. | source-verified |
| Exact source symbol | `installedSecurityCameras`, `theftDeterrenceFactor`, `theftNight`, `automationLabourHoursForState` | source-verified |
| Evidence class | All rows source-verified; runtime not re-probed. | source-verified |

## Trace

- **Control Night (no asset, no power, no input).** Source reading of
  `runNightAutomations`: `advanceInfrastructureNight` returns through no-asset
  tails, `advanceDrainageNight` skips fields without drainage,
  `advanceWasteInspectionNight` skips without waste state,
  `chargeAutomationAnnualMaintenance` skips without assets,
  `chargeAutomationLabourNight` skips at assetCount 0, there are no rules, the
  asset pass has no assets, `advancePowerNight` returns
  `applyPowerAvailabilityBucket(state)` which is the identity without a power
  seam, and the protected-structure branch is skipped. The automation subtree
  therefore returns the input unchanged and `executions` is empty; the
  scheduler adds no automation notice. (Other Night subsystems are outside this
  entity; not runtime-probed.)
- **Named downstream read of the persisted delta.** `theftNight` →
  `theftDeterrenceFactor` → `installedSecurityCameras` reads
  `assets[].conditionPct` and the power gate. Condition is persisted by
  `useAutomationAsset`, so a camera worn to 0 this Night cannot deter this
  Night's theft. A second downstream read is
  `automationLabourHoursForState` → `overheadReserveHoursForState`.
- **Failed / unpowered camera does not leave the enterprise silently
  unserved.** Worn: `no_execution_seam` + advisory, plus a condition alert at
  ≤ 10. Unpowered with a rule: `power_unavailable` notice naming
  refuel/buy. Unpowered without a rule: `no_enabled_rule` execution plus the
  `pausedAutomation` row in the infrastructure observation. The weakest case is
  `get_automation_status.security.camerasPowered = false`, which gives no
  reason; the observation view is the better surface.
- **Exact source symbol / evidence.** See matrix - source-verified.

## Stage checks

| Check | Result |
|---|---|
| Camera deters only with power and condition > 0 | PASS (`installedSecurityCameras`) |
| Control Night leaves automation state unchanged | PASS by source reading (not runtime-probed) |
| A named downstream read consumes the persisted delta | PASS (theft settlement and capacity budget) |
| Feeder/milker-style enterprise delta (inventory / milking clock) | N/A - no production enterprise for a camera |
| Failed or unpowered camera is not silently unserved | PARTIAL: advisory/notice/paused row exist; status tool gives no reason |

## Findings

- **SC-01 (High):** downstream theft read ignores the rule/execution, so the
  "enterprise" is not actually served by the automation loop.
- **SC-03 (High):** the capacity credit is not gated on a working camera.
