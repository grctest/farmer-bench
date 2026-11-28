# Stage 1 — Identity and profile

**Verdict: Fully functional** (AF-01 is doc citation only). Source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `AUTOMATION_ASSET_KINDS`/`PROFILES` load `auto_feeder` | `engine/automation-profiles.ts:13/:65`, re-export `automation-assets.ts:19-20` | source-verified |
| Profile: 2,500,000¢ capital, 180,000¢/yr, 3 kW, 1.5 h saved, 0.5 h required, min 40, rule `auto_feeder` | `automation-profiles.ts:68-78` | source-verified |
| `MAX_AUTOMATION_ASSETS = 20` | `automation-assets.ts` | source-verified |
| `scaleFor` counts head from persisted state; `get_automation_status` exposes condition/load/due service | `automation-assets.ts`, `tools/registry/operations.ts:954` | source-verified |

## Full trace

- **Public tool/schema:** `get_automation_status` (assetId); profile-derived values only.
- **Registration/availability:** status tool provider-visible; requires an owned asset.
- **Handler:** profile lookup (`automation-profiles.ts:65`) supplies all numbers; no caller-supplied values.
- **Engine mutation:** none at read; purchase mutates asset record.
- **Scheduler/Night:** condition/load advanced nightly.
- **Persisted state/invariants:** asset record; `state/invariants.ts:104`.
- **Observation/alert:** service/condition alerts (`operations.ts:954-955`).
- **Ledger/NAV:** capital in equipment bucket once (`scoring.ts`).
- **Exact symbols:** `AUTOMATION_ASSET_KINDS` `automation-profiles.ts:13`; `AUTOMATION_ASSET_PROFILES` `:65`; `scaleFor` `automation-assets.ts`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Profile loads with exact numbers (pass). Profile-derived not caller-supplied (pass). Symbol owner is leaf module (AF-01, low doc drift).
