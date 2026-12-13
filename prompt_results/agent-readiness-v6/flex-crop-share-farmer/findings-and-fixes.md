# Findings and fixes - flex and crop-share lease farmer

All findings **source-verified**; no runtime probe. Re-audit guard in `README.md`.

## New findings

### FL-1 - High - a lease created after an installment day never pays that installment

`leaseRentNight` (`src/farmbench/engine/finance/obligations-night.ts:353`) posts only when `clock.day` is exactly 1 or 215, and nothing prorates or catches up a lease created later in the year. `get_lease_status.upcomingRent` marks an installment unpaid only when `day >= clock.day` (`src/farmbench/tools/registry/leases.ts:1935`), so the missed installment is hidden too. Creating a lease on day 216 occupies the parcel for the rest of the year at zero rent (the day-1 installment of the next term covers the next year).

- Fix: in `createLeaseAgreement`/`create_lease` (and `lease_pasture`), prorate the annual rent to the remaining term or post the elapsed installment at signing; alternatively carry the missed installment into `installments` for the next due day. Also report past-due installments in `get_lease_status`.
- Positive regression: a lease created on day 216 owes the remainder of the year (prorated or on the next Night) and `upcomingRent` shows the missed installment as unpaid.
- Negative regression: a lease created on day 1 pays exactly the two published installments.

### FL-2 - Medium - rent renegotiations have no per-lease or per-year guard

`request_rent_renegotiation` (`land-auctions.ts:683`) creates a new pending request every call with no pending-request check, and `decide_rent_renegotiation` (`land-auctions.ts:789` -> `decideRentRenegotiationForState`, `lease-engine.ts:1880`) accepts each one, applies the new rent and moves landlord standing +1 per accept (-2 per refuse) with no daily/annual cap. Stacking N requests and accepting them in one day farms standing to the 100 cap and re-prices the rent N times.

- Fix: refuse a request while another is pending for the same lease, and cap decisions to one per lease per crop year (the `lastRenegotiatedYearIndex/Day` fields already exist).
- Positive regression: a second request while pending returns `PRECONDITION_FAILED`; a second accept in the same year returns `ALREADY_DECIDED`.
- Negative regression: next year's accept still applies and moves standing once.

### FL-3 - Low - renegotiation id is length-based

`request_rent_renegotiation` builds `RENEG-<year>-<day>-<array length + 1>` instead of a high-water mark. Because expired/decided rows are retained the collision is not reachable today, but any pruning or rollback could reuse an id.

- Fix: use `nextSequenceAfter('RENEG', requests, state.landAuctions?.renegotiationSequence)` with a persisted sequence.
- Positive regression: after deleting a request record the next id does not reuse the old one.
- Negative regression: ids remain stable across a replay.

### FL-4 - Low - notice identity is written twice

`give_lease_notice` writes both the year-stamped key and the legacy 3-segment key. The renewal reader prefers the year key and treats other years as stale, so the prior F1 is not reproduced, but the legacy key is a second identity for the same notice.

- Fix: write only the year-stamped key; migrate readers to it.
- Positive regression: renewal reads the current-year notice and ignores the previous year's.
- Negative regression: a legacy key alone still terminates the current term (backward compatibility).

### FL-5 - Medium - payable wall misstates crop-share and flex obligations

`CROP_SHARE_KIND` is a payable scheduled kind (`obligations-night.ts:57-62`), and the scheduled item's `amountCents` is the full gross revenue for crop-share (`leases.ts`, settlement item) and the base rent for flex, while the Night settlement pays only the landlord half (crop-share) or `max(flex, base rent)` (flex). `get_upcoming_obligations` therefore overstates crop-share obligations by the tenant's half and understates flex.

- Fix: store the landlord-payable amount on the scheduled item (or a separate field) and read that in `upcomingObligationItems`.
- Positive regression: the wall shows `revenueCents x 0.5` for a crop-share item and the quoted flex amount.
- Negative regression: the settlement still pays exactly the stored amount.

### FL-6 - Low - `lease_pasture` silently discards caller values

Clamped per-acre/per-AUM rates and a caller `acres` superseded by the bound field are dropped without an `ignoredArgs` echo (`ignoredArgs` is always empty in `lease_pasture`).

- Fix: echo replaced keys with the engine value.
- Positive regression: an out-of-band rate returns `ignoredArgs: ['rateCentsPerAcre']` plus the clamped rate.
- Negative regression: in-band values apply as before.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 1 | FL-1 |
| Medium | 2 | FL-2, FL-5 |
| Low | 3 | FL-3, FL-4, FL-6 |
