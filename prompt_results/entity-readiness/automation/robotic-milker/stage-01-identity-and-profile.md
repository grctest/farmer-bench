# Stage 1 — Identity and profile

**Verdict: Fully functional** (RM-04 doc citation only). Source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `AUTOMATION_ASSET_KINDS`/`PROFILES` load `robotic_milker` | `engine/automation-profiles.ts:13/:65`, re-export `automation-assets.ts:19-20` | source-verified |
| Profile: 18,000,000¢ capital, 900,000¢/yr, 6 kW, 4 h saved, 1.5 h required, min 40, `set_milking`, target `dairy_cow` | `automation-profiles.ts:79-87` | source-verified |
| `MAX_AUTOMATION_ASSETS = 20`; `scaleFor` counts dairy head | `automation-assets.ts` | source-verified |
| `get_automation_status` exposes condition/load/due service | `tools/registry/operations.ts:954` | source-verified |

## Full trace

- **Public tool/schema:** `get_automation_status`; profile-derived values only.
- **Registration/availability:** status provider-visible; owned asset required.
- **Handler:** profile lookup (`automation-profiles.ts:65`) supplies numbers; no caller-supplied values.
- **Engine mutation:** none at read.
- **Scheduler/Night:** condition/load advanced nightly.
- **Persisted state/invariants:** asset record; `state/invariants.ts:104`.
- **Observation/alert:** service/condition alerts (`operations.ts:954-955`).
- **Ledger/NAV:** capital in equipment bucket once.
- **Exact symbols:** `AUTOMATION_ASSET_KINDS` `automation-profiles.ts:13`; `AUTOMATION_ASSET_PROFILES` `:65`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Profile loads with exact numbers (pass). Profile-derived (pass). Leaf-module owner (RM-04, low doc drift).
