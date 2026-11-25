# Pure tenant farmer — agent readiness v6

One overall verdict: **Partially functional**.

Lease acquisition, field materialization, rent Night settlement, notice/renewal, and acreage compliance are wired. However, the public `settle_crop_share` tool accepts caller-supplied bushels, price, share, and costs, and the Night pass credits cash from those values with no backing sale — a caller-forged settlement money-mint defect. No runtime success is claimed.

## Technical support

**Partially functional.** `src/farmbench/tools/registry/leases.ts#leasesToolEntries` and `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` register the lease tools once. No built-in zero-owned-acre opening exists, but `sell_land` can release owned parcels and leased fields materialize plantable fields. Fixed-rent installments settle in `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`; crop-share/flex use `settle_crop_share` → `settleDueCropShare`.

## Economic result

**Not verifiable, and exploitable in source.** `settleDueCropShare` posts `cash debit / crop_sales credit` of `bushels × caller price` for crop-share agreements without verifying a delivered lot, so an agent can mint cash. Flex rent can be suppressed by understating caller revenue. No fixed-seed run was executed; no persona profitability is claimed.

## Scope

Lease-only tenure: fixed, flex, crop-share, and grazing. Land purchase, permanent improvements, and multi-decade forestry are out of scope; crop depth only as the revenue side. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon.

## Method and evidence labels

Source-first registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants tracing. Labels: **source-verified**, **committed-artifact**, **historical** (leads only). Nothing is **runtime-probed**.

## Severity counts

Critical 1, High 1, Medium 0, Low 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Lease acquisition | [stage-2-lease-acquisition.md](stage-2-lease-acquisition.md) | Fully functional |
| 3 Farming leased acres | [stage-3-farming-leased-acres.md](stage-3-farming-leased-acres.md) | Fully functional |
| 4 Rent and settlement | [stage-4-rent-and-settlement.md](stage-4-rent-and-settlement.md) | Not functional |
| 5 Renewal and exit | [stage-5-renewal-and-exit.md](stage-5-renewal-and-exit.md) | Fully functional |
| 6 Compliance and acreage | [stage-6-compliance-and-acreage.md](stage-6-compliance-and-acreage.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Not functional |

## Top open issues

- **F20-01 (Critical):** `settle_crop_share` crop-share branch lets the caller set bushels/price; Night mints cash without a backing sale.
- **F20-02 (High):** flex branch lets the caller set revenue/trigger, suppressing landlord rent.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
