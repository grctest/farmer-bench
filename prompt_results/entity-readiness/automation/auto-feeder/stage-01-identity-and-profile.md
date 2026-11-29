# Stage 1 — Identity and profile (auto feeder, rerun3)

Verified current: `auto_feeder` is a bounded, profile-derived capital asset (2,500,000¢, 180,000¢/yr, 3 kW, 1.5 h saved, 0.5 h required, min 40 head, `ruleKind='auto_feeder'`). Verdict: mostly functional (AF-01 doc).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Profile values | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES.auto_feeder` | source-verified | pass |
| Kind membership | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` includes `'auto_feeder'` | source-verified | pass |
| Max assets | `automation-assets.ts#MAX_AUTOMATION_ASSETS=20` | source-verified | pass |
| Scale from state | `automation-assets.ts#scaleFor/#scaleForAsset` | source-verified | pass |
| Status exposes condition/service/load | `get_automation_status` via `automationServiceObservation`, `automationLoadKw` | source-verified | pass |

## Full trace

- **Tool/action:** `get_automation_status`, `buy_automation`.
- **Handler:** reads profile fields only; no caller-supplied economics.
- **Observation/NAV:** condition and due-service alerts; capital in equipment NAV.

## Findings / now-fixed

- AF-01 (Low): cite the leaf owner `automation-profiles.ts`.
- Now-fixed: all numbers are profile-derived, not caller-supplied.
