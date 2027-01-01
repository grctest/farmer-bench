# 02 · Lease acquisition

**Run context:** seed `--seed 1` (not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365 (year 0, day 1–365).

## Goal

Lease acreage under all allowed structures (fixed, flex, crop-share,
pasture/grazing) through the public surface, verify rent pricing, field
materialization, tenure, unique IDs and auction windows.

## Findings summary

- All four allowed structures are implemented in the engine
  (`createLeaseAgreement` accepts `structure`), and rent is engine-derived:
  `catalogLeaseRentPerAcreCents` uses the catalog rate when present, else the
  soil/cycle auction reserve from `leaseAuctionReserveCentsPerAcre`.
- `create_lease` accepts `structure:'fixed'|'flex'|'crop_share'` in validation,
  but its **provider-visible schema omits `structure`** (PTF-04) — an agent
  following the exported schema cannot discover flex/crop-share acquisition.
- `create_lease` and `lease_pasture` materialize a unique field via
  `nextFieldId`; `leaseIdentityConflict` blocks duplicate lease ids and
  second active leases on a parcel/pasture field.
- Mid-season acquisition misses the day-1 installment (PTF-02): a lease created
  on day ≥ 2 never pays the day-1 installment for that crop year.
- `bid_on_land_auction` rent lots open only day 250–265 (sale 120–135) and
  `create_lease`/`lease_pasture` are the unrestricted M/A/E paths.

## Evidence matrix

| Stage action | Public tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Lease a catalog parcel (fixed) | `create_lease` (`leases`, M/A/E); requires `parcel_id`/`parcelId` via `allOf` anyOf | `leasesToolEntries` (`leases.ts:539`); no gate | `leases.ts:543` invoke | appends agreement + leased parcel + field; `leaseIdentityConflict`; `catalogLeaseRentPerAcreCents` | Night `leaseRentNight` (`obligations-night.ts:393`) | `leases.agreements`, `land.parcels` (`tenure:'leased'`), `fields`; `assertLeaseRentObligations` requires two positive installments | `get_lease_status`, `get_upcoming_obligations`, `observation.cashFlow` | `leaseRentNight` debits rent/credits cash (day 1/215); NAV `leaseRentLiability` | `create_lease`, `createLeaseAgreement` (`lease-engine.ts:236`), `splitLeaseRent` (`lease-engine.ts:325`) | source-verified |
| Lease flex / crop-share | `create_lease` + `structure` | validation accepts `structure`; **provider schema omits it** (PTF-04) | same | creates agreement with flex/crop-share; `payableLeaseInstallmentCents` returns 0 | `settleDueCropShare` (`lease-engine.ts:1192`); flex rent = max(engine flex, annualRent) | agreement.structure persists | `get_lease_status` shows pending settlements | rent posted on Night from elected schedule; NAV excludes flex/crop-share from contracted rent | `createLeaseAgreement`, `leaseStructureSettlement`, `flexLeaseRentCents` (`lease-engine.ts:643`) | source-verified |
| Lease pasture / grazing | `lease_pasture` (`leases`, M/A/E); `acres` or `animal_unit_months`, `rate_cents_per_acre`/`rate_cents_per_aum` | `leases.ts:1646`; no gate | `leases.ts:1648` | clamps rate, `grazingLeaseCents`, creates grazing agreement + field/parcel; bound-field path reads `fieldId` (unadvertised, PTF-05) | `leaseRentNight` charges grazing installments as fixed/grazing | field gets `pastureAcres`; `assertLeaseRentObligations` applies to grazing | `get_lease_status` | rent on day 1/215 (see PTF-02 if mid-season) | `lease_pasture`, `grazingLeaseCents` (`parcel-transfers.ts`), `clampGrazingRatePerAumCents` | source-verified |
| Bid a rent auction | `bid_on_land_auction` (`leases`, M/A/E); `auction_id`, `bidCents`/`bidCentsPerAcre`/`bid` | `land-auctions.ts:327`; window 250–265 for `kind:'rent'`; `available` none | `land-auctions.ts:329` | `settleLeaseAuction`; engine reserve; creates fixed lease `source:'auction'` + parcel + field; posts first installment now | `leaseRentNight` owns later installments; `renewLeasesOnNoticeDay` at day 185 | lease + parcel + field; auction lot `status:'won'`; once key `settlement:lease-auction-first:<id>:<year>` | `get_land_auctions` lists lot; `get_lease_status` shows lease | first installment split cash/accounts_payable; `leaseRentLiability` in NAV | `bid_on_land_auction`, `settleLeaseAuction` (`lease-engine.ts:928`) | source-verified |
| Default lease ID | n/a | internal | `nextLeaseSequenceId` | sequence from highest persisted suffix | n/a | unique lease id | n/a | n/a | `nextLeaseSequenceId` (`lease-engine.ts`), `leaseIdentityConflict` | source-verified |

## Gates

- **Exposed:** ⚠️ — entries exist and are provider-visible, but `create_lease`'s
  exported schema omits `structure` (PTF-04) and `lease_pasture`'s omits
  `fieldId`/`parcelId` (PTF-05). Required alternatives are present.
- **Reachable:** pass — M/A/E, no prerequisites/cash gate for `create_lease`
  (rent is a future obligation); `bid_on_land_auction` is window-gated.
- **Executed:** pass — handlers mutate state synchronously with conflict checks.
- **Effective:** ⚠️ — rent is engine-derived (catalog band/reserve), tenure and
  fields persist; mid-season lease misses day-1 installment (PTF-02).
- **Observable/recoverable:** pass — `get_lease_status` returns lease rows,
  notice fields and pending settlements; rejection codes are specific
  (`UNKNOWN_PARCEL`, `ALREADY_HELD`, `AUCTION_BELOW_RESERVE`, `CAPACITY_EXCEEDED`).
- **Settled/durable:** ⚠️ — agreements/parcels/fields survive the next tick;
  rent settlement handled by Night (subject to PTF-02).
- **Repeatable:** pass — second parcel/auction lease allowed; same parcel
  blocked by `ALREADY_HELD`.

## Status

- Evidence class: `source-verified` + `local-static-check` (schema/validator).
- Outcome: partially functional; acquisition works for fixed/grazing/auction,
  flex/crop-share discoverability broken; runtime not re-probed.

**Post-remediation (2026-12-31):** `create_lease` exposes `structure`, `lease_pasture` exposes (and accepts) `fieldId`/`parcelId`, and a mid-season lease backfills its day-1 installment (PTF-02, PTF-04, PTF-05). See [findings-and-fixes.md#Implementation status](findings-and-fixes.md).
