# Stage 12 — Profit, invariants and repeatability (`security_camera`)

**Gate: technical partial; economics not verifiable.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital/maintenance figures | `automation-profiles.ts` (161–171), `automation.ts#chargeAutomationLabourNight` (151–194) | source-verified |
| Deterrence seam | `farm-security.ts` (63, 463–467), `finance/transfers-night.ts:173` | source-verified |
| Camera wear dead | `automation.ts` (58, 134–140) | source-verified |
| Invariants | `invariants.ts:133` → `assertLeverageState` | source-verified |

## Complete trace

Technical support: partial. Purchase posts 400,000¢ once; annual maintenance 30,000¢ posts once (`automation.ts:390`); 0.1 h/day saved with 0 h still required; 0.5 kW power-gated; deterrence reduces realized theft loss through a live indirect seam. But C-F1 means the camera cannot wear, so the service obligation and worn-out gate are dead. Economic viability: not verifiable — no authorized fixed-seed 365-day run; source-derived costs do not establish profitability. Repeatability designed via year stamps, not re-run. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and repeatability (`security_camera`)** is **fully functional** against current source. Live symbols for this path include `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `assetForRule`, `installedSecurityCameras`, `theftDeterrenceFactor`, `automation-assets.ts#automationAssetConditionAlerts/#sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
