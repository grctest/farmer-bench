# Stage 5 — Deterrence math (farm-security farmer)

## Stage verdict

**Partially functional.** `theftDeterrenceFactor` correctly composes cameras, powered controls, condition and patrol recency once with a 0.05 floor, but a worn-out camera voids the camera term without a high-severity observation alert (the automation status tool does carry a service hint), and the factor is whole-farm.

## Scope

Verify `theftDeterrenceFactor` combines serviced/powered cameras, control condition/persistence, power availability and patrol recency exactly once; test the floor and outage behavior.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | No dedicated tool; computed in `get_security_status` and consumed at Night | source-verified |
| Provider schema / aliases | n/a | source-verified |
| Dispatcher validation | n/a | source-verified |
| Handler | `get_security_status` publishes the computed factor | source-verified |
| Engine mutation | `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:345-375` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/transfers-night.ts#theftNight:160-162` multiplies severity loss by the factor | source-verified |
| Persisted state / invariants | `SecurityControlRecord.conditionPct`, `SecurityState` patrol stamp, automation asset condition, `extendedSystems.power` | source-verified |
| Observation | Raw factor in status; no camera-condition or power-outage alert | source-verified |
| Ledger / NAV / scoring | Resulting loss posted once in `theftNight`; no separate deterrence scoring bucket | source-verified |

## Positive path

A serviced, powered camera sets the base factor to `CAMERA_LOSS_SHARE = 0.25`; each non-expired control multiplies by `1 - coverage × condition/100` (skipped when `powerRequired && !powerAvailable`); a patrol within 7 days multiplies by 0.9; result clamped to [0.05, 1] and rounded to 0.001.

## Negative / guard path

`powerAvailable` false (grid outage without adequate generator) drops powered lighting/alarm and camera terms silently; a camera at `conditionPct <= 0` stops counting with no observed alert. `elapsed < 0` or `> persistenceDays` skips a control.

## Citations

`src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`, `src/farmbench/engine/farm-security.ts#CAMERA_LOSS_SHARE`, `src/farmbench/engine/automation-assets.ts#installedSecurityCameras`, `src/farmbench/engine/power-system.ts#powerAvailable`, `src/farmbench/engine/finance/transfers-night.ts#theftNight`, `src/farmbench/engine/automation.ts`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- FS-79-3 — Medium — camera wear (`src/farmbench/engine/automation.ts` `useAutomationAsset`) can void deterrence silently; add an alert naming `service_automation` when `conditionPct <= 20` and publish powered coverage in status.
- FS-79-1 — Medium — the factor takes no site argument; see stage 3.
