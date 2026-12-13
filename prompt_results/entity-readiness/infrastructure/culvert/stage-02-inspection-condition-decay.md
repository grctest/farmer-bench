# Stage 2: Inspection and condition decay

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Mechanic | Behaviour | file:line | Evidence |
|---|---|---|---|
| Tool | `inspect_infrastructure_asset` requires the run seed | `src/farmbench/tools/registry/infrastructure.ts:237-290` | source-verified |
| Risk | `min(0.95, ((100-condition)/100)*0.3 + overdue*0.002)` | `src/farmbench/engine/infrastructure-assets.ts:916-927` | source-verified |
| Seeded draw | `uniform(seed,'machinery', day, 'infrastructure:<id>')` | `infrastructure-assets.ts:920-926` | source-verified |
| New failure | failed + dates + `max(0, condition-15)`, once per episode | `infrastructure-assets.ts:927-946` | source-verified |
| Pass | stamps inspection day/year, clears due-notice stamp | `infrastructure-assets.ts:929-935` | source-verified |
| Night failure | same -15 write | `infrastructure-assets.ts:3253` | source-verified |

**INF-01 (Low):** `infrastructureOverdueDays`
(`infrastructure-service.ts:103-115`) ignores `lastInspectedDay`, so a late
inspection leaves a phantom overdue offset into the next year; the Night gate
(`infrastructure-assets.ts:3236-3241`) separately requires `day >= dueDay`.
The inflated overdue feeds failure risk (`tests/unit/asset-fixes-infrastructure.test.ts:150-186`
pins the current arithmetic).

Stage verdict: **fully functional** with INF-01.
