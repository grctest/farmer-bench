# Security camera (`security_camera`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/automation-09-security-camera.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Original verdict -> enhanced verdict: Fully functional technically; economic result not established -> Fully functional technically; economic result not established (one new Medium bypass).**

Enhancement pass (source-only): 0 findings confirmed (none existed), 0 corrected, 0 invalidated, 1 new. The notice-only effect and the `theftDeterrenceFactor` seam are confirmed, but deterrence is read from the installed asset without requiring an enabled rule, while wear only happens when a rule binds - so an unbound camera deters forever at condition 100 (NEW-01).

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
| 9 | NAV/repeatability | Fully functional | capital counted once in the condition-scaled automation NAV bucket (`scoring.ts:221-231`, `:608`); resale now live via `sell_automation` (`operations.ts:685-696`, `sellAutomationAsset` `automation-assets.ts:505-569`) - the earlier "resale not traced" was stale |
| 10 | Failure modes | Fully functional | specific codes and recovery |
| 11 | Profit/invariants | Not established | depends on theft event frequency and loss size |

## Findings

No material finding originally. Enhancement pass adds one Medium bypass:

### NEW-01 - Deterrence is rule-independent but wear is rule-dependent (Medium)

- Evidence class: source-verified.
- Where: `installedSecurityCameras` counts any `security_camera` with `conditionPct > 0` and `powerAvailable` (`automation-assets.ts:295-303`), and `theftDeterrenceFactor` reads it (`farm-security.ts:469-503`, `CAMERA_LOSS_SHARE = 0.25` at `:63`) with no check of an enabled rule. Wear happens only in the Night execution path for assets bound by a rule (`automation.ts:745-783`; an unbound asset records `no_enabled_rule`).
- Why it matters: buying the camera without ever setting the `security` rule yields permanent deterrence at condition 100 (no wear, no service), while an agent that follows the advertised flow binds the rule, wears the camera to 0 in 100 nights and loses deterrence until it pays the 30,000c service. The rule is strictly worse than no rule - a hidden optimal strategy and an inverted incentive (Medium: hidden state / agent friction).
- Fix: gate `installedSecurityCameras` on an enabled `security` rule bound to the camera (or on `assetForRule(state, 'security')` returning it), so deterrence requires the same execution seam that drives wear; alternatively wear cameras for deterrence regardless of rules.
- Positive regression: camera with no enabled rule -> no deterrence (or wear); camera with a bound, serviced, powered rule -> deterrence and wear both apply.
- Negative regression: an unpowered or worn camera still counts zero; the notice-only Night effect remains honest.

Method: [verification.md](verification.md).
