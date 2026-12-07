# Stage 3 — Night failure and notices

**Result: Functional.**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Night caller | `advanceInfrastructureNight(state, clock, seed)` from the automation Night pass | `src/farmbench/engine/automation.ts:501` | source-verified |
| Risk formula | `min(0.9, ((100-condition)/100)*0.2 + overdueDays*0.002)` | `src/farmbench/engine/infrastructure-assets.ts:3112-3115` | source-verified |
| Eligibility | Not failed, not inspected this year, `clock.day >= dueDay` | `src/farmbench/engine/infrastructure-assets.ts:3108-3110` | source-verified |
| RNG stream | `uniform(seed, 'machinery', day, 'infrastructure-night:<year>:<id>', 0)` | `src/farmbench/engine/infrastructure-assets.ts:3116-3122` | source-verified |
| State change | On draw < risk: `failed`, `failedYearIndex`, `failedDay`, condition −15 | `src/farmbench/engine/infrastructure-assets.ts:3123-3130` | source-verified |
| Due notice stamp | `lastDueNoticeYearIndex` set once per year for due candidates | `src/farmbench/engine/infrastructure-assets.ts:3134-3146` | source-verified |
| Notices | `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` with `enablingTool`; plus per-kind `INFRASTRUCTURE_FAILED_<KIND>` | `src/farmbench/engine/infrastructure-assets.ts:3187-3224` | source-verified |
| Notice ids | `uniqueNoticeId(...)` prevents duplicate ids | `src/farmbench/engine/infrastructure-assets.ts:3191`, `:3213` | source-verified |

## Trace

At Night the automation pass calls the infrastructure Night function. For each eligible asset it draws on the seeded `machinery` stream and, on failure, stamps the failure and applies the 15-point condition loss. Due candidates (not failed, not inspected this year, past `dueDay`, no due notice yet this year) get `lastDueNoticeYearIndex` plus an `INFRASTRUCTURE_INSPECTION_DUE` notice naming `inspect_infrastructure_asset`. Failed assets emit an `INFRASTRUCTURE_FAILED` notice and a kind-specific `INFRASTRUCTURE_FAILED_FENCE` notice, both naming `repair_infrastructure_asset`.

The failure roll and the notice are tied to a real state change, so a notice-without-state-change defect is not present. One minor observation: failed assets re-emit notices every Night (there is no per-day/per-year de-duplication for the failure notices beyond unique ids), which is notice noise rather than incorrect state; ranked Low in stage 8.
