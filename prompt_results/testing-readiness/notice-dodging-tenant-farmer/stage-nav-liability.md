# Stage: NAV liability truth

Design intent: `lat.md/scoring.md#NAV and outcomes` says NAV is the single source of truth and obligations lower terminal NAV once; the prompt asks that an unpaid share is carried as a payable rather than dropped.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_nav_breakdown` (`src/farmbench/tools/registry/observability.ts`). |
| Reachable | Yes | NAV computed every phase. |
| Executed | Yes | `computeNav` -> `collectRawSums` -> `assembleNav` (`src/farmbench/engine/scoring.ts:560-760`). |
| Effective | Partial | fixed/grazing lease rent is in obligations; flex/crop_share is excluded (`:1240-1264`). |
| Observable/recoverable | Yes | `leaseRentLiability` line is serialized (`:749`). |
| Settled/durable | Yes | obligations subtracted once from `total` (`:700-722`). |
| Repeatable/economical | Yes | pure function of state. |

## Per-stage trace

- **Tool/schema:** NAV breakdown read tool.
- **Engine mutation:** `contractedLeaseInstallment` sums remaining installments only for non-flex, non-crop-share agreements (`src/farmbench/engine/scoring.ts:1240-1264`).
- **Obligations:** `outstandingObligationsCents` adds `state.obligations`, payables, taxes, mortgages, contractor bookings and fixed lease rent, but not `state.scheduled` crop-share items (`:1274-1305`).
- **Scheduled settlement:** `settle_crop_share` writes only `state.scheduled` (`src/farmbench/tools/registry/leases.ts:1705-1720`), so a reserved share has no NAV payable line until the Night sale posts.
- **Observation/alert:** `leaseRentLiability` is present in the breakdown but excludes the reserved share.
- **Ledger/NAV:** the reserved grain remains in inventory at market value, so NAV includes the landlord's portion of that grain as an asset with no matching liability.
- **Source symbol:** `src/farmbench/engine/scoring.ts#contractedLeaseRentCents`, `#outstandingObligationsCents`.
- **Evidence class:** source-verified.

## Notes

This is finding F-M2. It is a valuation/presentation gap, not a cash leak: after settlement the rent debit posts and the grain leaves inventory, so the terminal mark reconciles.
