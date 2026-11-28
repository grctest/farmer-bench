# Stage 6 — Lifecycle timing (right, too early, too late)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Chain `buildFishPond`→`stockFishPond`→`advanceAquacultureNight`→`createFishHarvestWorkOrder`→`harvestFishPond`→`sellFish`→`careForFishPond` each real handler | `animal-enterprises.ts:619/:718/:453/:409/:…/:1047/:913` | source-verified |
| Chain cannot skip prerequisite | `animal-enterprises.ts` guard checks (`UNKNOWN_ID`/`UNKNOWN_FIELD`/season) | source-verified |
| Early harvest <1.5 lb lower grade; late accrues mortality/feed | `animal-enterprises.ts:819-838`, `:524-529` | source-verified |
| Growth days/season published in observation | `buildPondStatus` `:309-321` | source-verified |

## Full trace

- **Public tool/schema:** seven lifecycle actions with exact schemas.
- **Registration/availability:** each step requires prior state + season/work order.
- **Handler:** `createFishHarvestWorkOrder` (`:409`) creates a `proposed` work order; `harvestFishPond` requires active order; `advanceAquacultureNight` accumulates growth.
- **Engine mutation:** pond → fish inventory lot on harvest; grade persisted.
- **Scheduler/Night:** nightly growth/mortality via `runTick`.
- **Persisted state/invariants:** pond/work order/lot state; `state/invariants.ts:104`.
- **Observation/alert:** `daysRemaining = max(0, 120 - growthDays)` (`:309`) disclosed.
- **Ledger/NAV:** sale cash at graded price.
- **Exact symbols:** `createFishHarvestWorkOrder` `animal-enterprises.ts:409`; `advanceAquacultureNight` `:453`; `harvestFishPond`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Every step reachable with prerequisites (pass). Too-early yields lower grade, too-late accrues mortality/feed (pass). Work-order activation real (pass).
