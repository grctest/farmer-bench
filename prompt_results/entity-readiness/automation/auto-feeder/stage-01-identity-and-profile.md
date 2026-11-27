# Stage 1 — Identity and profile

**Verdict: Mostly functional.** Profile values match the brief; the cited symbols live in a leaf module. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `auto_feeder`: capital 2,500,000¢, service 180,000¢, 3 kW, 1.5 h saved, 0.5 h still required, min scale 40, ruleKind `auto_feeder` | `src/farmbench/engine/automation-profiles.ts:68-78` | source-verified |
| `AUTOMATION_ASSET_KINDS` includes auto_feeder | `automation-profiles.ts:13-23` | source-verified |
| `MAX_AUTOMATION_ASSETS = 20` | `src/farmbench/engine/automation-assets.ts:49` | source-verified |
| `scaleFor` counts head/acres from persisted state | `automation-assets.ts:73-103` | source-verified |
| `get_automation_status` exposes condition/service/load | `tools/registry/operations.ts:922` | source-verified |

## Full trace

- **Public tool / exact schema.** `get_automation_status` (`operations.ts:922`) returns `service: automationServiceObservation(state)` and `conditionAlerts` (`:954-955`).
- **Handler / engine mutation.** Profile is read-only authority; all numbers derived from `AUTOMATION_ASSET_PROFILES`, never from caller args.
- **Night caller.** `runNightAutomations` reads profiles for labour/load.
- **State + invariants.** `extendedSystems.automationAssets.assets` bounded by 20 (`invariants-extra.ts:322`).
- **Observation / alert.** Status tool publishes condition, due service, load.
- **Ledger / NAV.** Capital in equipment bucket (stage 10).
- **Exact source symbols.** `AUTOMATION_ASSET_KINDS` `automation-profiles.ts:13`; `AUTOMATION_ASSET_PROFILES` `:65`; re-export `automation-assets.ts:19-20`; `MAX_AUTOMATION_ASSETS` `:49`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- AF-01: cited owner `automation-assets.ts` re-exports, but the authoritative definitions are in `automation-profiles.ts`. Low drift; values all match.
