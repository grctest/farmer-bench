# Findings and fixes — Adaptive strategy-switching farmer (re-run)

**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28). The prior table (`265dcc16`, re-run `b22a8a34`) was re-verified symbol-by-symbol; **the open gap still reproduces**. Regression scenarios are **proposed, not executed**. Evidence **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F15-02 | Medium | 5 | `retire_enterprise target=livestock` returns OK after `state.livestock = []` (`diversification.ts:641-653`) without settling herd-linked inventory lots, work orders, contracts or cash. The apiary branch (654-674) marks contracts `settled` with `fulfilledColonies: 0` and posts no booking-fee settlement, unlike the live no-delivery settlement path in `bees.ts`. | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries:621-674`; comparable settlement `src/farmbench/engine/bees.ts` (`settlementKind`) | source-verified | Route livestock retirement through liquidation of remaining `productUnits`/inventory lots and cancellation of herd work orders/contracts with ledger postings; settle apiary contracts through the existing booking-fee `settlementKind` instead of a bare status write. | Retire a flock holding a wool lot and active herd-work session; assert inventory, work orders, contracts and cash settle once with no orphaned seam. | Retire the same enterprise twice; assert `NOT_FOUND` on the second call with no duplicate posting or residual NAV. |

## Re-statused prior findings

- **F15-01 — FIXED (re-verified).** `advanceSpeciesChoresNight` is imported and called from `src/farmbench/engine/labor-system.ts:76,701`, so a mid-season livestock/poultry pivot gets its missed-chore Night pass.
- **F15-03 — FIXED (re-verified).** Active events are filtered by tick in observations and emitted as alerts with `expiresAtTick`.
- **F15-02 — STILL OPEN (source-verified).** `diversification.ts:641-674` still clears records without settlement; `diversification.ts` changed only cosmetically since the prior audit.

## Now-fixed items (resolved since earlier audits, re-verified current)

- F15-01, F15-03 — fixed and re-verified. **source-verified.**
- Opportunity-slice rotation (`selectObservedOpportunities` persona-critical slot + relevance) — re-verified current. **source-verified.**
- No previously-open finding was resolved by commits after the prior audit. **source-verified.**
