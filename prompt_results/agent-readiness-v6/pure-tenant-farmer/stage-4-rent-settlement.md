# Stage 4: Rent and settlement

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: automatic fixed/grazing installments vs public `settle_crop_share`, exactly-once Night postings, correct payable-wall and NAV treatment.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Executed | rent Night posting | `leaseRentNight` (`obligations-night.ts:333`), called `finance-system.ts:180` | source-verified | pass |
| Executed | installment days | `LEASE_INSTALLMENT_DAYS = [1, 215]` (`lease-engine.ts:41`) | source-verified | pass |
| Effective | only fixed/grazing post installments | `payableLeaseInstallmentCents` (`lease-engine.ts:432-442`) | source-verified | pass |
| Exposed | `settle_crop_share` | `leases.ts:1443` | source-verified | pass |
| Executed | share Night settlement | `settleDueCropShare` (`lease-engine.ts:1141`), called `lending-night.ts:143` | source-verified | pass |
| Settled | exactly-once marker | uncovered marker includes lease id + day (`obligations-night.ts:409-419`) | source-verified | pass |
| Observable | payable wall | `upcomingObligationItems` (`obligations-night.ts:62`) | source-verified | **defect T-02** |
| Settled/NAV | rent liability | `contractedLeaseRentCents` (`scoring.ts:1240-1263`) | source-verified | **defect T-01** |

## Per-stage trace

- **Tool/schema:** `settle_crop_share` requires `leaseId`/`lease_id` (`leases.ts:1470-1483`); structure is derived from the agreement, not the caller (`leases.ts:1499`).
- **Registration/availability:** phase `M/A/E` (`leases.ts:1446`).
- **Handler:** fixed leases are refused by the share path (`leases.ts:1500-1510`); caller economics (`revenueCents`, `priceCentsPerUnit`, `triggerCents`, ...) are listed as ignored (`leases.ts:1511-1523`).
- **Engine mutation:** crop-share sells the reserved lot through `sellSpotLot` and debits landlord share; flex posts the engine settlement, floored at the agreed rent (`lease-engine.ts:1207-1258`, `1340-1368`).
- **Scheduler/Night caller:** `lending-night.ts:143` calls `settleDueCropShare`; `finance-system.ts:180` calls `leaseRentNight`.
- **Persisted state/invariants:** scheduled items are removed on settlement (`lease-engine.ts:1100-1116`); reserve quantity is read from persisted scheduled items (`market-sale-paths.ts:45`).
- **Observation/alert:** settlement posts `CROP_SHARE_SETTLED`, `CROP_SHARE_SETTLEMENT_BLOCKED` or `CROP_SHARE_SHORTFALL` notices (`lease-engine.ts:1118-1139`).
- **Ledger/NAV:** rent debits `rent`, credits `cash`; NAV counts only remaining fixed/grazing rent (T-01).
- **Source symbol:** `leaseRentNight` (`obligations-night.ts:333`), `settleDueCropShare` (`lease-engine.ts:1141`).
- **Evidence class:** source-verified.

## Result

Settlement itself posts once and rejects caller-forged economics. Two accounting defects remain: NAV omits pending flex/crop-share rent (T-01) and the payable wall reports the scheduled nominal rather than the engine settlement (T-02). Enhancement pass: **NEW-01** adds a rent-timing leak - installments whose day passed before the lease was signed are never collected (a lease signed after day 215 pays no rent until next year), and `contractedLeaseRentCents` treats them as paid.
