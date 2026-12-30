# 02 — Inspection and condition decay

## Scope

Verify the inspection risk formula, the seeded draw, the failure state stamp and the −15 condition loss; confirm a passed inspection stamps the date and the due-day clock survives a year boundary; confirm condition actually decays over time.

## Evidence matrix

| Gate | Public tool / schema | Handler → engine | Persisted state + invariants | Observation | Ledger | Status | Evidence |
|---|---|---|---|---|---|---|---|
| Exposed | `inspect_infrastructure_asset` — declared schema `{assetId: string}` (canonical provider name `asset_id`), required `assetId`, `phase: 'M/A/E'` | `infrastructureToolEntries` order 59.92 | — | returns `{asset, failed}` | — | **pass** | source-verified |
| Reachable | needs `context.seed`; missing seed → `VALIDATION_ERROR` | invoke | — | specific reason | — | **pass** | source-verified |
| Executed (formula) | `risk = min(0.95, ((100 − condition)/100)×0.3 + overdue×0.002)` | `inspectInfrastructureAsset` line 1091 | — | — | — | **pass** | source-verified |
| Executed (draw) | `uniform(seed, 'machinery', clock.day, \`infrastructure:${assetId}\`, 0)` | line 1096 | — | — | — | **pass** (not year-scoped — LANE-12) | source-verified |
| Executed (state) | on failure: `failed:true`, `failedYearIndex`, `failedDay`, `conditionPct = max(0, condition − 15)`; on pass: `lastInspectedYearIndex`/`lastInspectedDay` | lines 1107–1124 | `assertInfrastructureState` requires failed Date fields when `failed:true`; clears `lastDueNoticeYearIndex` | notice: `INFRASTRUCTURE_FAILED_<KIND>` only at Night | no cash | **pass** | source-verified |
| Condition decay | **none** — no time-based write anywhere | `advanceInfrastructureNight` has no wear step | condition stays 100 until weather/flood | — | — | **FAIL** — LANE-02 | source-verified |
| Due-day clock across year | `infrastructureOverdueDays = (yearIndex − origin)×365 + day − dueDay` | `infrastructure-service.ts` lines 87–103 | `lastInspectedYearIndex` persisted | status/overdue read | — | **FAIL** — LANE-01 (adds a full 365 days after any previous-year inspection) | source-verified |
| Re-inspection of failed | returns `code OK`, `failed:false` while state stays failed | `inspectInfrastructureAsset` + registry | persisted `failed:true` retained | agent sees "ok" | — | **FAIL** — LANE-07 | source-verified |

## Trace

1. Tool entry `inspect_infrastructure_asset` (`src/farmbench/tools/registry/infrastructure.ts` line 273) requires `context.seed`; it calls `inspectInfrastructureAsset(state, assetId, context.seed)`.
2. `inspectInfrastructureAsset` computes `overdue = infrastructureOverdueDays(state, existing)` then `risk = min(0.95, ((100 − conditionPct)/100)*0.3 + overdue*0.002)`.
3. Draw: `uniform(seed, 'machinery', clock.day, \`infrastructure:${assetId}\`, 0)` — deterministic on stream/seed/day/label; **no `yearIndex` in the key** (LANE-12).
4. `newlyFailed = failed && existing.failed !== true`; it stamps `failed/failedYearIndex/failedDay` and lowers condition by 15 only when `newlyFailed`.
5. A passed inspection updates `lastInspectedYearIndex` and `lastInspectedDay`, clears `lastDueNoticeYearIndex` via `withoutDueNoticeStamp`, and returns `applyInfrastructureServiceDerates`.
6. `advanceInfrastructureNight` uses the same −15 loss and the same `infrastructureOverdueDays` clock (stage 03).
7. Cross-year arithmetic (source-derived): lane `dueDay = 150`. Register day 10 year 0 → at day 150 year 0, overdue = 0, risk = ((100−100)/100)×0.3 + 0 = 0 (no failure possible). Inspect day 160 year 0 → year 1 day 150: overdue = 365, risk = 0 + 0.73 on a condition-100 lane. That is LANE-01: an annual clock that treats the previous year's inspection as 365 days overdue.

## Findings

- **LANE-02 (High):** no condition decay; a healthy lane's inspection has zero risk in year 0 and can never fail absent weather.
- **LANE-01 (High):** overdue clock adds a full year after any previous-year inspection; 73% Night/inspection risk on a pristine lane at its next due day.
- **LANE-07 (Medium):** re-inspecting a failed lane reports `OK`/`failed:false` while state remains failed.
- **LANE-12 (Low):** the seeded draw is keyed on `clock.day` without `yearIndex`.

## Verdict

- **Partially functional** — inspection and its failure stamping exist and are wired, but there is no condition decay and the due-day clock miscomputes overdue across the year boundary.
- Evidence class: `source-verified`; `runtime-probed`: none.
