# Stage 4 — Leasing

Intended behavior: an agent takes fixed, flex, 50/50 crop-share and pasture/grazing leases; rent settles on the correct schedule and only once per tenancy form; notices and renewal/termination are enforceable; crop-share and auction settlements post real cash. Design intent: `lat.md/land-water.md#Leases`, `lat.md/finance-night.md#Tax and obligations`, `lat.md/tool-catalog.md#Money and risk`.

## What works now

- **Lease creation is validated and farmable (`LE-09`, `LE-10` FIXED):** `create_lease {}` is now rejected with `VALIDATION_ERROR` (`must have required property 'parcelId'`); with a parcel it materializes a leased parcel and a plantable field, using the calibrated rent default and derived soil. `src/farmbench/tools/registry/leases.ts#create_lease:69`.
- **Lease read/notice/termination tools exist (`LE-10` FIXED):** `get_lease_status` (`leases.ts:669`) returns structure, annual rent, installments, `noticeFiledDay`, `terminated` and `upcomingRent`; `give_lease_notice` (`:714`) writes `lease_notice:<leaseId>:<filedDay>` and reports `timely`; `terminate_lease` (`:786`) sets `terminated` and removes future scheduled rent. Probe: `get_lease_status {}` on seed 1 returned `home_place_40`, structure `fixed`, rent 900,000¢, installments [450000,450000], noticeDay 185, two unpaid `upcomingRent` rows.
- **No more rent double-charge (`LE-09` FIXED):** `payableLeaseInstallmentCents` (`src/farmbench/engine/lease-engine.ts:216-226`) returns 0 for `flex` and `crop_share`, so `leaseRentNight` (`src/farmbench/engine/finance/obligations-night.ts:278`) only posts cash installments for fixed/grazing leases.
- **Grazing/AUM rent is real (`LE-09` FIXED):** `lease_pasture` uses `grazingLeaseCents` and passes a positive `annualRentCents` override into `createLeaseAgreement` (`src/farmbench/tools/registry/leases.ts:438-474`), so AUM leases carry a real payable instead of 0.
- **Notice/renewal is wired (`LE-07`, `LE-09` FIXED):** `renewLeasesOnNoticeDay` (`src/farmbench/engine/lease-engine.ts:1011`) reads the `lease_notice:` marker at day 185 and auto-renews on miss; it is called at Night (`src/farmbench/engine/finance/lending-night.ts:94`).
- **Crop-share settlement posts real cash (`LE-09` FIXED):** `settle_crop_share` schedules a `crop_share_settlement` item and `settleDueCropShare` (`src/farmbench/engine/lease-engine.ts:871-960`) settles it at Night as a bushels×share `crop_sales` split with the landlord share leaving as rent.
- **Auction losses are clean (`LE-17` FIXED):** registered `AUCTION_BELOW_RESERVE`/`AUCTION_OUTBID` codes, zero harness faults (stage 3).

## What is broken / missing now

- **NEW-1 (High, NEW): the flex-lease trigger bonus is computed but never paid at Night.** `settle_crop_share`'s flex branch (`src/farmbench/tools/registry/leases.ts:516-590`) accepts `revenueCents`, `triggerCents` and `bonusSharePct`, computes a `landlordCents` with `leaseStructureSettlement`, returns it in `data`, but **stores only** `cropshare_<id>_cycle` and `cropshare_<id>_flexPct` in `programsState.funds` (`:574-581`). At Night, `settleDueCropShare` (`src/farmbench/engine/lease-engine.ts:890-896`) calls `leaseStructureSettlement` with only `commodityCycleIndex` and `flexSharePct` — no revenue/trigger/bonus. So the actual ledger posting is the plain cycle-scaled rent, silently dropping the advertised trigger payment. A flex lease with a revenue trigger therefore does not pay the bonus the agent was told it would.
- **LE-10 (Medium, partial): `negotiate_lease` is still a broken duplicate.** It edits `annualRentCents` but not `installments` or parcel rent, so Night charges the old amount; the canonical path is `give_lease_notice` + re-lease / renegotiation. The tool should be aliased to the real renegotiation path or removed to avoid misleading the agent. `src/farmbench/tools/registry/community.ts#negotiate_lease`.
- **LE-07 (partial): lease termination notices are visible in `Observation.deadlines`, but auction deadlines are not** (stage 1/3).

## Exact fixes

- **NEW-1:** in `settle_crop_share`'s flex branch (`src/farmbench/tools/registry/leases.ts:574-581`), persist `revenueCents`, `triggerCents` and `bonusSharePct` into `programsState.funds` under the same `cropshare_<id>_*` namespace, and in `settleDueCropShare` (`src/farmbench/engine/lease-engine.ts:890-896`) pass those values into `leaseStructureSettlement` so the ledger posting uses the trigger. Verify: a flex settlement with a met trigger pays the bonus in the Night ledger entry, and the returned `data.landlordCents` equals the posted amount.
- **LE-10:** alias `negotiate_lease` (`src/farmbench/tools/registry/community.ts:526`) to the rent-renegotiation path that recomputes `installments` and the parcel's `annualRentCents`, or remove it in favour of `request_rent_renegotiation`. Verify: a negotiated rent change is reflected in the next `leaseRentNight` posting.
- **LE-07:** add auction deadlines to observation (stage 1 fix).

Evidence: seed-1 dispatcher probes of `create_lease {}`, `get_lease_status`, `lease_pasture`, `give_lease_notice`/`terminate_lease` availability, and source audits of `leases.ts`, `lease-engine.ts`, `obligations-night.ts` and `lending-night.ts`.
