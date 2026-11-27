# Findings and fixes — land-and-capital expansion farmer

No grounded defect was re-derived from current source for this persona. The table is intentionally empty; no finding was manufactured to fit a template.

| ID | Severity | Stage | Grounded finding | Exact current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan action |
|---|---|---|---|---|---|---|---|---|
| — | — | — | No source-verified finding. | — | — | — | — | — |

## Notes on checked non-findings

- Land-enterprise annual payment is excluded from `src/farmbench/engine/scoring.ts#assembleNav` `total` (it is reported as a breakdown field only), so the former NAV double count is absent in current source.
- `src/farmbench/engine/parcel-transfers.ts#parcelSaleQuoteCents` accepts `marketValueCents`, but the `sell_land` handler passes state-held parcel value, not a caller label (`src/farmbench/tools/registry/leases.ts:430`).
- `settleLeaseAuction` is an internal helper called by `src/farmbench/tools/registry/land-auctions.ts:352`, not a public tool.
- NAV buckets for automation, sensors, water rights, machinery, and structures are present in `src/farmbench/engine/scoring.ts#computeDetailedNav`.

All of the above remain runtime-unverified; see verification.md.
