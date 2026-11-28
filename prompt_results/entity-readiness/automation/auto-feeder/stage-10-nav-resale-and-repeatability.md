# Stage 10 — NAV, resale and repeatability

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No code finding (AF-01 doc only).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Capital and maintenance appear once in equipment NAV/cash | `automation-assets.ts`, `engine/scoring.ts` | source-verified |
| Not double-counted with structure/power buckets | `scoring.ts` | source-verified |
| Second season shows persisted condition, service due, rule binding | `automation-assets.ts`, `automation.ts` | source-verified |

## Full trace

- **Public tool/schema:** `get_automation_status`, `get_farm_status`, `get_ledger`.
- **Registration/availability:** status tools require owned asset.
- **Handler:** NAV reads equipment bucket once; condition/rule persisted on asset record.
- **Engine mutation:** service restores condition; rule binding persists.
- **Scheduler/Night:** condition/rule advanced nightly.
- **Persisted state/invariants:** asset/rule records; `state/invariants.ts:104`.
- **Observation/alert:** due-service alert across year boundary.
- **Ledger/NAV:** equipment capital + service once; no double count.
- **Exact symbols:** `AUTOMATION_ASSET_PROFILES` `automation-profiles.ts:65`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Capital/maintenance once (pass). No double count (pass). Persistence across boundary at source (pass; no runtime probe).
