# Verification - pure tenant farmer

## Recorded inputs

Seed `20`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| Opening leased parcel, 40-acre starting lease | `src/farmbench/engine/scenario.ts:570-585`; `src/farmbench/catalog/data/parcels.json`; `src/farmbench/catalog/parcels.ts#STARTING_LEASED_ACRES` |
| Leased-parcel exclusion from NAV | `src/farmbench/engine/scoring.ts:1494-1501` |
| `create_lease`, `buy_land`, `sell_land`, `lease_pasture`, `settle_crop_share`, `get_lease_status`, `give_lease_notice`, `terminate_lease` | `src/farmbench/tools/registry/leases.ts:384,774,1048,1317,1590,1898,1965,2032` |
| `createLeaseAgreement`, `CROP_SHARE_KIND`, `renewLeasesOnNoticeDay`, `renegotiateLeaseRent`, `settleDueCropShare` | `src/farmbench/engine/lease-engine.ts` |
| `leaseInstallments`, `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay` | `src/farmbench/engine/lease-shared.ts` |
| `leaseRentNight`, `PAYABLE_SCHEDULED_KINDS` incl. `CROP_SHARE_KIND`, `upcomingObligationItems` | `src/farmbench/engine/finance/obligations-night.ts:52-56` |
| `leaseIdentityConflict`, `nextLeaseSequenceId` | `src/farmbench/engine/lease-engine.ts` |

## What the source establishes

- The persona's zero-owned-acre premise is the canonical opening, and NAV treats leased land as possession only.
- Rent structures, notices, renewal and compliance all have live state-derived paths.

## What the source cannot establish

- Profitability of a tenant year on a fixed seed.
- Runtime dispatcher success (no probe run).
