# Stage 5 — Budget, labs, and use

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Tool / helper | Registration | Handler → mutation | Night caller | Persisted state | Observation | Ledger | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|
| `manage_forage action=budget` (`targetHeadDays`, `note`) | order 24.85 | `forage.ts#setForageBudget`: floor, safe-integer + max-head-days bound (`MAX_FORAGE_BUDGET_HEAD_DAYS` from safe-integer arithmetic), closure recomputed and safe-checked; returns `coverDays` + `forageBudgetClosure` | Closure purchase in `advanceForageNight` (below) | `forage.budget{targetHeadDays,note≤500,setYearIndex,setDay}` | Status `budget`/`budgetClosure`; `forage:cover` high alert while short | None at set time | source-verified | Partial (F23-05) |
| `forageCoverDays` / `forageBudgetClosure` | engine helpers | Cover = held hay+silage kg ÷ Σ head×`dailyForageAllowanceKgPerHead` (0 when no livestock — a 0 that reads as "no cover" rather than "no demand"); closure demand from `dailyWinterStoredForageRationKgPerHead` (hay/silage split), shortfall per product, emergency kg at `NOMINAL_FEED_VALUE_CENTS_PER_KG` (30 ¢/kg) | — | Reads inventory + herds | Status payload | — | source-verified | Pass |
| Night budget closure | — | `applyForageBudgetClosure`: if shortfall >0, mint emergency `hay`/`silage` inventory lots (`FORAGE-EMERGENCY-FEED-<year>`) and post `inventory` debit / `cash` credit **with no cash-affordability check**; once-per-year guard is a notice-id presence check | `advanceForageNight` tail (labor Night pass) | Emergency lots (ordinary inventory, prefix-disclosed in status) | `FORAGE_FEED_COVER_SHORTFALL` notice | Cash can go negative (ledger-derived balance) — F23-05 | source-verified | Partial |
| `manage_forage action=test` (`lotId|lot_id`) | order 24.85, phase `M/A/E` | `forage.ts#testForageLot`: lot exists + held quantity >0, pending-test cap 24, cash ≥ 4,500 ¢ (`FORAGE_TEST_COST_CENTS`); **no duplicate-pending guard per lot**; posts via `pay` (`crop_protection` debit) | Resolution in `advanceForageNight`: at `resultDay = ordered + FORAGE_TEST_TURNAROUND_DAYS` (3, `forage-constants.ts:4`), RFV = lot quality ± seeded noise (`uniform(seed,'forage',day,test:id)`, ±8) | Pending test records; resolved tests pruned that pass | Status `pendingTests` count; lot `testedRfv` | −4,500 ¢ per test | source-verified | Partial (F23-04) |
| RFV revaluation | Night | `lotsWithResults`: `valueCentsPerKg = max(6, round(old × clamp(rfv/100,0.6,1.2)))`; inventory lot revalued to `heldQty × newPerKg` and stamped `testedRfv` | advanceForageNight | Lot + inventory `testedRfv` | Status lot `testedRfv` | Book-value change only (no cash) | source-verified | Partial (F23-04) |
| Home feed use | `topUpWinterReserve` (`livestock-nutrition.ts:1032`) | Winter top-up consumes ordinary `hay`/`silage` inventory (`consumeStoredForage`) into herd feed reserve; no second feed ledger (expense books at consumption per its contract) | Livestock tick (before labor Night pass in canonical order, so provenance reconciles the same night) | Inventory down; **provenance `quantityKg` stale until Night/sale sync** | Status `availableKg` reads held inventory (honest); lot-level `quantityKg` can lag intraday | Feed expense at consumption | source-verified | Pass |

## Trace

Delayed results follow the shared latency shape (3 days) but resolve **inside** `advanceForageNight`, not via physical letters — prompt §1 anticipated this ("current forage tests resolve their own delayed result, so verify rather than assume letter routing" — verified: no letter/mailbox symbol touched in `testForageLot`/`advanceForageNight`).

**F23-04 (RFV compounding)**: revaluation multiplies the lot's *current* `valueCentsPerKg` by the new RFV factor. A second test ordered after the first resolves (record pruned, `testedRfv` stamped) therefore applies its factor on top of the first — two RFV-60 tests price the lot at 0.36× base instead of ~0.6×. Within one night, multiple pending tests for one lot resolve to the first found (`tests.find`), so duplicate pending tests (allowed, each charged 4,500 ¢) waste cash and the second result is silently discarded.

**F23-05 (closure affordability)**: `applyForageBudgetClosure` buys the full shortfall at nominal value regardless of `finance.cashCents`; the once-per-year guard is `state.notices.some(id === key)` — correct while notices persist, but the purchase itself never checks affordability or posts debt. NAV impact at purchase is neutral (cash −30 ¢/kg, inventory +30 ¢/kg book), so the hazard is a negative-cash farm with a full barn rather than minting.

## Gate verdict: Partial

Budget/lab/feed paths are live and single-ledger (no invented second feed economy — verified: consumption is through ordinary inventory). Gaps: F23-04, F23-05.
