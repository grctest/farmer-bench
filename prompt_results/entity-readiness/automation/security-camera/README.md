# Security camera (`security_camera`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/automation-09-security-camera.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

- Profile: 400,000c capital, 30,000c/yr service, 0.5 kW, 0.1 h saved, rule `security` (`src/farmbench/engine/automation-profiles.ts`).
- The Night effect is honestly **notice-only**: `AUTOMATION_SECURITY_MONITORED` states that the notice alone changes no state and that deterrence applies only while a serviced, powered camera exists and is read by the gated theft-night path (`src/farmbench/engine/automation-effects.ts`).
- The indirect seam is real: `installedSecurityCameras` (serviced, powered cameras) is imported by `src/farmbench/engine/farm-security.ts`, where `theftDeterrenceFactor` multiplies realized theft loss. A worn or unpowered camera stops counting.
- Economic result: **not established** (400,000c + 30,000c/yr vs avoided theft loss needs an outage/theft run).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Purchase gate | Fully functional | cap/cash codes, `AUTO-ASSET-<n>`, single posting, no mutation on failure |
| 2 | Rule binding | Fully functional | `security` rule kind; `assetForRule`; unbound -> advisory |
| 3 | Night execution / advisory | Fully functional | executed once/night; advisory/power paths change no state |
| 4 | Effect | Fully functional (notice-only + deterrence seam) | notice is explicit; `installedSecurityCameras` filters `conditionPct > 0` and `powerAvailable`; consumed by `theftDeterrenceFactor` |
| 5 | Condition/service | Fully functional | -1/night, 30,000c service, 10% alert, worn excluded |
| 6 | Power/load | Fully functional | 0.5 kW, backup check, `power_unavailable` |
| 7 | Enterprise interaction | Fully functional | deterrence only from a working camera; a failed camera leaves exposure |
| 8 | Observation/alerts | Fully functional | status + observation helpers live |
| 9 | NAV/repeatability | Partially functional | capital counted once; resale not traced |
| 10 | Failure modes | Fully functional | specific codes and recovery |
| 11 | Profit/invariants | Not established | depends on theft event frequency and loss size |

## Findings

No material finding. The "notice-only" branch is honest and the indirect seam is a real persisted read, exactly as the rubric allows. Method: [verification.md](verification.md).
