# Stage 3 — Night failure and notices

**Result: Functional.**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Night caller | `advanceInfrastructureNight(state, clock, seed)` | `src/farmbench/engine/automation.ts:501` | source-verified |
| Risk formula | `min(0.9, ((100-condition)/100)*0.2 + overdueDays*0.002)` | `src/farmbench/engine/infrastructure-assets.ts:3112-3115` | source-verified |
| Eligibility | not failed, not inspected this year, `day >= dueDay` | `src/farmbench/engine/infrastructure-assets.ts:3108-3110` | source-verified |
| RNG stream | `uniform(seed, 'machinery', day, 'infrastructure-night:<year>:<id>', 0)` | `src/farmbench/engine/infrastructure-assets.ts:3116-3122` | source-verified |
| State change | `failed`/`failedYearIndex`/`failedDay`, condition −15 | `src/farmbench/engine/infrastructure-assets.ts:3123-3130` | source-verified |
| Due notice stamp | `lastDueNoticeYearIndex` once per year | `src/farmbench/engine/infrastructure-assets.ts:3134-3146` | source-verified |
| Notices | `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` + per-kind code, with `enablingTool` | `src/farmbench/engine/infrastructure-assets.ts:3187-3224` | source-verified |

## Trace

The automation Night pass calls the infrastructure Night function. Eligible assets draw on the seeded `machinery` stream; a failing draw stamps the failure and applies −15 condition. Due candidates get a once-per-year due notice naming `inspect_infrastructure_asset`; failed assets emit `INFRASTRUCTURE_FAILED` and `INFRASTRUCTURE_FAILED_GATE`, both naming `repair_infrastructure_asset`. Notices correspond to real state changes (no notice-only failure). Failed assets re-emit notices each Night (unique ids), which is noise, not a correctness defect (Low, stage 8).
