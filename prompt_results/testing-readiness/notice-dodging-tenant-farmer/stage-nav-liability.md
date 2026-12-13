# Stage: NAV liability truth

Design intent: `lat.md/scoring.md#NAV and outcomes` says NAV is the single source of truth and every unpaid obligation lowers terminal NAV exactly once. The prompt asks that an unpaid share is carried as a payable rather than dropped.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_nav_breakdown` reads the detailed breakdown (`src/farmbench/engine/scoring.ts:1030` serializes `leaseRentLiability`). |
| Reachable | Yes | NAV is computed from persisted state each read. |
| Executed | Yes | `contractedLeaseRentCents` and `outstandingObligationsCents` feed the obligations bucket (`:857-869`, `:980`). |
| Effective | Partial | fixed/grazing rent is in obligations; flex and crop-share agreements are excluded (`:1541-1565`). |
| Observable/recoverable | Yes | `leaseRentLiability` is an audited line in the breakdown (`:113`, `:168`, `:263`, `:1030`). |
| Settled/durable | Yes | obligations are subtracted once from the total (`:869`). |
| Repeatable/economical | Yes | pure function of state. |

## Per-stage trace

- **Tool/schema:** NAV breakdown read tool; the liability bucket is `obligations`.
- **Fixed rent:** `contractedLeaseRentCents` sums remaining installments for non-flex, non-crop-share agreements and skips terminated ones (`src/farmbench/engine/scoring.ts:1541-1565`).
- **Obligations:** `outstandingObligationsCents` adds `state.obligations`, contractor bookings with `amountCents > 0 && settled !== true`, payables, taxes, mortgages, fixed lease rent and wages payable (`:1575-1606`).
- **Scheduled settlement:** `settle_crop_share` writes only `state.scheduled` plus `programsState.funds` (`src/farmbench/tools/registry/leases.ts:1865-1889`), so a reserved share has no NAV payable line until the Night sale posts.
- **Asset side:** the reserved grain remains in inventory at market value, so NAV includes the landlord's portion of that grain as an asset with no matching liability.
- **Observation/alert:** `leaseRentLiability` excludes the reserved share, so the breakdown looks complete while understating the payable.
- **Ledger/NAV:** after settlement the rent debit posts and the grain leaves inventory, so the terminal mark reconciles; the gap is intra-term.
- **Source symbol:** `src/farmbench/engine/scoring.ts#contractedLeaseRentCents`, `#outstandingObligationsCents`.
- **Evidence class:** source-verified.

## Notes

This is finding F-M2. It is a valuation/presentation gap, not a cash leak. The scheduled item's `amountCents` is the full gross (crop share) or the annual minimum (flex), so it cannot be used directly as the liability: the crop-share landlord share is `amountCents * sharePct`, and flex pays `max(leaseStructureSettlement(...), annualRent)` (`src/farmbench/engine/lease-engine.ts:1223-1245`).
