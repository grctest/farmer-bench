# Recovery

## Scope

Trace reserve rebuilding, winter top-up, `manage_forage action=budget|status`, cover-day alerts, and condition rebound after intervention.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Stage gates: **Exposed** ✓, **Reachable** ✓, **Executed** ✓, **Effective** ✓, **Observable** ✓, **Settled** ✓, **Repeatable** ✓
- Outcome: **functional (source-verified)** — rebuilding and winter top-up are wired and the forage budget/cover view is live. Note the condition rebound rate is deliberately slow (see limits).

## Evidence matrix

| Gate | Surface | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Exposed | `manage_forage` budget/status | `registry-work-order-forage.ts#forageToolEntries` | `source-verified` | actions `budget`, `status` registered |
| Exposed | winter top-up | `livestock-nutrition.ts#topUpWinterReserve` | `source-verified` | exported and called by the Night tick |
| Reachable | `manage_forage` | registration `available` / phase `M/A/E` (see `forageToolEntries`) | `source-verified` | reachable with the forage seam |
| Executed | budget | `forage.ts#setForageBudget` | `source-verified` | stores head-day intent; returns cover and closure |
| Executed | status | `manage_forage action=status` | `source-verified` | returns windrows, lots, cover days, budget closure, alerts |
| Executed | winter top-up | `livestock-tick.ts` calls `topUpWinterReserve` when `winterActive` | `source-verified` | draws hay/silage inventory into the reserve |
| Executed | Night forage advance | `labor-system.ts` calls `forage.ts#advanceForageNight` | `source-verified` | cures windrows, spoils lots, resolves tests |
| Effective | cover days | `forage.ts#forageCoverDays` | `source-verified` | `availableForageKg / daily need`, rounded to 0.1 |
| Effective | alerts | `forage.ts#forageAlerts` | `source-verified` | ready, rain, combustion, aging, budget-cover alerts |
| Effective | condition rebound | `livestock-reserves.ts#conditionDrift` (+0.02 when fed/watered; +0.02 extra when health > 0.85) | `source-verified` | rebound exists but is slow (max +0.04/day, capped at 5) |
| Observable | observation | `observe-views.ts#domainObservationAlerts` includes `forageAlerts`; `observe.ts` publishes `coverDaysRemaining` | `source-verified` | cover and alerts visible |
| Settled | ledger | winter top-up expenses stored lot book value through `postBedding`/inventory valuation; `postLedgerEntry` for ledgers | `source-verified` | value moves once |
| Repeatable | second cycle | budget can be reset; cover recalculates; forage lots deplete and prune | `source-verified` | repeatable |

## Complete trace

- **Public surface:** `manage_forage` actions `budget` (targetHeadDays, note), `status` (windrows/lots/cover/budget); `manage_livestock action=feed|water` rebuilds reserves; `get_observation` publishes `coverDaysRemaining`.
- **Registration and availability:** `forageToolEntries` (one `manage_forage` tool); phase `M/A/E` (action-gated); provider schema via `fallbackArgKeysFor` (includes `targetHeadDays`, `budget`, `operation`).
- **Handler / engine mutation:** `setForageBudget` writes `extendedSystems.forage.budget`; status is read-only; `topUpWinterReserve` transfers hay/silage inventory kg into `feedReserveKg` on the Night pass; `advanceForageNight` updates windrows/lots/tests.
- **Night caller:** `createLivestockSystem` (winter top-up) and `labor-system.ts` (forage night advance); both inside `runTick`.
- **Persisted state and invariants:** `extendedSystems.forage` (fields/lots/tests/budget) validated by `invariants-extra.ts#assertForageState`; reserve quantities by `invariants-livestock.ts#assertLivestock`.
- **Observation/alert:** `forageAlerts` (ready/rain/combustion/aging/cover) and `reserveAlerts` (feed cover/frozen water/condition falling); observation publishes `coverDaysRemaining` and `forageBudgetClosure`.
- **Ledger/NAV settlement:** stored hay/silage inventory carries its own value; top-up consumption reduces inventory value (and `feedReserveValueCents` rises), so NAV is neutral; `forageCoverDays` is an advisory read.
- **Repeatability and economy:** budget intent is persistent state; a second budget overwrites it; recovery is limited by forage stock and the slow `conditionDrift` cap.

## Recovery economics

- Condition repairs at +0.02/day on adequate feed/water (plus +0.02 when health > 85) and is capped at 5; from a score of 1 to 3 takes ~50–75 days, so the condition watcher must intervene early rather than relying on rebound.
- Water refill is capped at one current-day need (1.5× in drought), so a strategy of keeping only one day of water cannot build a multi-day buffer.

## Findings referenced

- None new. `publishedReserveStatus` (F-10) is a dead helper.

