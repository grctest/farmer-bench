# Stage 2: Inspection and condition decay

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Mechanic | Behaviour | file:line | Evidence |
|---|---|---|---|
| Tool | `inspect_infrastructure_asset` (operations, M/A/E) requires the run seed | `src/farmbench/tools/registry/infrastructure.ts:237-290` | source-verified |
| Risk | `min(0.95, ((100-condition)/100)*0.3 + overdue*0.002)` | `src/farmbench/engine/infrastructure-assets.ts:916-927` | source-verified |
| Seeded draw | `uniform(seed, 'machinery', day, 'infrastructure:<id>')` | `infrastructure-assets.ts:920-926` | source-verified |
| On failure | sets `failed`, `failedYearIndex`, `failedDay`, and applies `max(0, condition-15)` for a *newly* failed asset | `infrastructure-assets.ts:927-946` | source-verified |
| On pass | stamps `lastInspectedDay`/`lastInspectedYearIndex`, clears the due-notice stamp | `infrastructure-assets.ts:929-935` | source-verified |
| Night decay | a Night-detected failure also applies `max(0, condition-15)` | `infrastructure-assets.ts:3253` | source-verified |

Correction to the prompt premise: the -15 condition penalty is applied by
*inspection* as well as Night, but only once per failure episode
(`newlyFailed = failed && existing.failed !== true`, `:931-932`); re-inspection
never charges it again. There is no gradual condition wear outside failures -
`structuresWearNight` covers `state.structures`, not infrastructure assets.

**INF-01 (Low):** `infrastructureOverdueDays`
(`infrastructure-service.ts:103-115`) uses only `lastInspectedYearIndex`, not
`lastInspectedDay`, so an inspection after the due day leaves a phantom overdue
offset of up to 365 days in the following year (pinned by
`tests/unit/asset-fixes-infrastructure.test.ts:150-186`: never-inspected grows
365/year; inspected at day 120 with due 110 still reports 10). The Night roll and
due notice are additionally gated on `clock.day >= asset.dueDay`
(`infrastructure-assets.ts:3236-3241`), so the two disagree in the early part of
a year. The inflated overdue feeds the failure risk, so a healthy asset can
carry a large risk penalty.

Stage verdict: **fully functional** with INF-01.
