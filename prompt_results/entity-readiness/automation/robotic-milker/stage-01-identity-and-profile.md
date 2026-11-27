# Stage 1 — Identity and profile

**Verdict: Mostly functional.** Profile values match the brief; definitions live in `automation-profiles.ts`. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `robotic_milker`: capital 18,000,000¢, service 900,000¢, 6 kW, 4 h saved, 1.5 h still required, min scale 40, ruleKind `set_milking` | `src/farmbench/engine/automation-profiles.ts:79-90` | source-verified |
| `targetSpeciesIds: ['dairy_cow']` scopes scale to dairy head | `automation-profiles.ts:88` | source-verified |
| `MAX_AUTOMATION_ASSETS=20`, `scaleFor` | `src/farmbench/engine/automation-assets.ts:49`, `:73` | source-verified |
| `get_automation_status` exposes condition/service/load | `tools/registry/operations.ts:922` | source-verified |

## Full trace

- **Public tool / exact schema.** `get_automation_status`, `buy_automation`; all numbers profile-derived.
- **Handler / engine mutation.** Profile is read-only authority.
- **Night caller.** `runNightAutomations` uses profile for labour/load.
- **State + invariants.** Fleet cap 20 (`invariants-extra.ts:322`).
- **Observation / alert.** Status tool publishes condition/load/service.
- **Ledger / NAV.** Capital in equipment bucket.
- **Exact source symbols.** `AUTOMATION_ASSET_PROFILES` `automation-profiles.ts:65`; `scaleForAsset` `automation-assets.ts:111`; re-export `automation-assets.ts:19-20`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- RM-01 seed: profile `ruleKind:'set_milking'` at `automation-profiles.ts:89`.
- RM-04 (Low): cited symbol owner is `automation-profiles.ts`, not `automation-assets.ts` (re-exported).
