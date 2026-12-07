# Stage 2 — Inspection and condition decay

Inspection must use the seeded formula and update stamps; Night must apply the `−15` condition loss; the 100-day clock must advance correctly across years.

## Verdict

**Partially functional.** The formula, stream and stamps match; the `−15` split is only realised for Night-initiated failures; the overdue arithmetic is inflated; there is no ordinary wear.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| Inspection risk `min(0.95, ((100−condition)/100)*0.3 + overdue*0.002)` | `src/farmbench/engine/infrastructure-assets.ts:889-893` | source-verified |
| Seeded `machinery` draw keyed `infrastructure:<id>` | `src/farmbench/engine/infrastructure-assets.ts:894-901` | source-verified |
| Failed draw sets `failed/failedYearIndex/failedDay`, condition untouched | `src/farmbench/engine/infrastructure-assets.ts:902-913` | source-verified |
| Passed inspection updates `lastInspectedYearIndex`/`lastInspectedDay` | `src/farmbench/engine/infrastructure-assets.ts:904-905` | source-verified |
| Night applies `conditionPct − 15` only on a Night-initiated failure | `src/farmbench/engine/infrastructure-assets.ts:3123-3131` | source-verified |
| Night skips assets already failed, so inspection-detected failures never get `−15` | `src/farmbench/engine/infrastructure-assets.ts:3108` | source-verified |
| No infrastructure wear in `structuresWearNight` | `src/farmbench/engine/finance/structure-wear-night.ts:15-53` | source-verified |
| `infrastructureOverdueDays` adds 365 per year | `src/farmbench/engine/infrastructure-service.ts:103-115` | source-verified |

## Trace

- **Public tool/schema:** `inspect_infrastructure_asset` (`assetId`/`asset_id`), phase `M/A/E`, requires run seed.
- **Registration/availability predicate:** asset must exist.
- **Handler:** `inspectInfrastructureAsset`.
- **Engine mutation:** inspection stamps, possible `failed`.
- **Scheduler/Night caller:** `advanceInfrastructureNight` via `runNightAutomations` (`automation.ts:501`).
- **Persisted state/invariants:** failure date completeness.
- **Observation/alert:** status + notices.
- **Ledger/NAV settlement:** NAV follows condition.
- **Exact symbols:** `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `infrastructureOverdueDays`.
- **Evidence class:** source-verified.

## Defect detail

Same arithmetic as pump stage 2: with `dueDay = 100`, an inspection on year 0 day 100 yields 365 overdue days on year 1 day 100, so Night risk for a healthy generator jumps to 0.73. See G-02.
