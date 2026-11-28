# Findings and fixes — Adaptive strategy-switching farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). The prior v6 table (commit `265dcc16`) was re-verified symbol-by-symbol; `diversification.ts` is unchanged since, so F15-02 remains open. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F15-02 | Medium | 5 | `retire_enterprise target=livestock` returns OK after `state.livestock = []` (diversification.ts:641-653) without settling herd-linked inventory lots, work orders, contracts or cash. The apiary branch (654-674) marks contracts `settled` with `fulfilledColonies: 0` and posts no booking-fee settlement, unlike the live no-delivery settlement path. | src/farmbench/tools/registry/diversification.ts#diversificationToolEntries:621-674; comparable settlement src/farmbench/engine/bees.ts (booking-fee `settlementKind`) | source-verified | Route livestock retirement through liquidation of remaining `productUnits`/inventory lots and cancellation of herd work orders/contracts with ledger postings; settle apiary contracts through the existing booking-fee `settlementKind` instead of a bare status write. | Retire a flock holding a wool lot and an active herd-work session; assert inventory, work orders, contracts and cash settle once with no orphaned domain seam. | Retire the same enterprise twice; assert `NOT_FOUND` on the second call with no duplicate posting or residual NAV. |

## Re-statused prior findings

- **F15-01 — FIXED (re-verified).** `advanceSpeciesChoresNight` called from `labor-system.ts:701` (import line 76), so a mid-season livestock/poultry pivot gets its missed-chore Night pass.
- **F15-03 — FIXED (re-verified).** `observe-views.ts` filters active events by tick; `buildObservationTail` emits them as alerts with `expiresAtTick`.
- **F15-02 — STILL OPEN (source-verified).** `diversification.ts:641-674` unchanged since prior audit; retirement still clears records without settlement.

## Now-fixed items (resolved since earlier audits, re-verified current)

- F15-01, F15-03 — fixed and re-verified. **source-verified.**
- Opportunity-slice rotation via `selectObservedOpportunities` (persona-critical slot + relevance ranking) — fixed in an earlier commit, re-verified current. **source-verified.**
