# 4 Leasing — Partially functional (source-verified); F11-01 Low still open

| Tool | Evidence |
|---|---|
| `create_lease` (leases.ts:344) | owner-only (`hasLeaseBindingAuthority` → UNAUTHORIZED_BINDING); catalog parcel required; ALREADY_HELD; acres ≤ parcel.acres; rent = `catalogLeaseRentPerAcreCents` (catalog stated → clampLeaseRentPerAcreCents, else auction-reserve derived, else Story County) — caller rent → ignoredArgs (`:471`); structures fixed/flex/crop_share/grazing validated (`LEASE_STRUCTURES:104`); `createLeaseAgreement` (lease-engine); materializes leased parcel + plantable field |
| `lease_pasture` (leases.ts:1166) | per-acre or per-AUM via `grazingLeaseCents` (parcel-transfers.ts:228) + clamps; caller rates → ignoredArgs |
| `settle_crop_share` (leases.ts:1371, closed schema) | structure derived from agreement (fixed rejected, no double-charge); caller share/price/revenue → ignoredArgs (`:1439`); schedules Night item, crop-share bushels reserved (`cropShareReservedQuantity`) until `settleDueCropShare` (lease-engine); flex floor = annualRent (`:1473`) |
| `get_lease_status` (:1679), `give_lease_notice` (:1729), `terminate_lease` (:1796) | notice status via `leaseNoticeStatus` using `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` — **actual owner is `engine/lease-shared.ts:17,22`, not `leases.ts`** as prompt cites (Low doc drift, F11-03); renewal `leases.ts:leaseRenews:21` / lease-engine `leaseRenewsAutomatically:610` |
| Rent Night | `leaseRentNight` (obligations-night.ts:332): days 1 & 215 installments via `payableLeaseInstallmentCents`; shortfall → landlord standing −4 once per lease/day (application key idempotent `:362`) + `postUncoveredObligation`; terminated skipped |
| Renegotiation ×2 | `request_rent_renegotiation` (land-auctions.ts:582, cycle+landlordScore via `renegotiateLeaseRent`, caller proposed clamped into offer) AND `negotiate_lease` (community.ts:1626, standing-discount only). Both append pending RENEG* requests with deadline; neither moves rent until `decide_rent_renegotiation` / Night expiry. No guard against multiple simultaneous pending requests for same lease traced — F11-01 Low |

Flex trigger: `flexLeaseRentWithTriggerCents` (parcel-transfers.ts:160);
crop-share 50/50: `cropShareFiftyFiftyCents:187`. Missed-notice recovery =
auto-renewal + recurrence day observable in status.
