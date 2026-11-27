# Findings and fixes — Adaptive strategy-switching farmer

Severity-ranked, re-derived from current source. Regression scenarios are proposed, not executed.
Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding | Exact current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F15-02 | Medium | 5 | `retire_enterprise target=livestock` returns OK after `state.livestock = []` without settling herd-linked inventory lots, work orders, contracts or cash. The apiary branch marks contracts `settled` with `fulfilledColonies: 0` and posts no booking-fee settlement, unlike the live no-delivery settlement path. | src/farmbench/tools/registry/diversification.ts#diversificationToolEntries:641-673; comparable settlement src/farmbench/engine/bees.ts (booking-fee `settlementKind`) | Route livestock retirement through liquidation of remaining `productUnits`/inventory lots and cancelation of herd work orders/contracts with ledger postings; settle apiary contracts through the existing booking-fee `settlementKind` instead of a bare status write. | Retire a flock holding a wool lot and an active herd-work session; assert inventory, work orders, contracts and cash are settled once and no domain seam is orphaned. | Retire the same enterprise twice; assert `NOT_FOUND` on the second call with no duplicate posting or residual NAV. |

## Re-statused prior findings

- **F15-01 — FIXED.** `advanceSpeciesChoresNight` is called from `labor-system.ts#runNightDomainPasses:701`, so a mid-season livestock/poultry pivot gets its missed-chore night pass.
- **F15-03 — FIXED.** `observe-views.ts:2696` now filters active events by tick and `buildObservationTail` emits them as alerts with `expiresAtTick`, so onset-only event visibility no longer holds.
