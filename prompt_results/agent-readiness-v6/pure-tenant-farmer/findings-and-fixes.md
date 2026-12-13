# Findings and fixes - pure tenant farmer

Counts: **High 2, Medium 1, Low 1**, plus one preserved finding re-verified
resolved. No Critical established in source.

---

## T-01 (High) - Mid-season lease creation escapes rent installments

**Evidence class:** source-verified (code-path arithmetic).

Rent for a fixed lease is charged only when the clock day equals an
installment day, days 1 and 215
(`src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, 353-461;
`src/farmbench/engine/lease-engine.ts#leaseRentDueToday`, 421-434). Lease
creation posts no rent (`src/farmbench/tools/registry/leases.ts:398-540`, no
ledger call), and the lease term still starts on day 1
(`LEASE_TERM_START_DAY = 1`, `lease-engine.ts:349`). A lease created after
day 1 therefore owes nothing until day 215. If the tenant gives timely notice
and the day-185 renewal marks the lease terminated
(`lease-engine.ts:687-689,705-724,1640-1700`), the day-215 installment is
skipped too, so the land can be farmed for up to 184 days with zero rent.
Scoring also treats any installment before the current day as paid
(`scoring.ts:1551-1554`), so the NAV rent liability is correspondingly low.

**Fix:** in `createLeaseAgreement`/the `create_lease` handler, charge or book
the already-passed installment(s) at creation (prorated to the creation day),
or refuse `create_lease` after day 1 unless the tenant pays the outstanding
installment. Keep the two-installment Night posting as the single payer.

**Positive regression:** a lease created on day 60 posts the first
installment (or a prorated amount) immediately, and terminating at day 185
still leaves a nonzero rent expense for the possession period.
**Negative regression:** a lease created on day 1 is unchanged (day-1 and
day-215 installments only), and a replayed Night still cannot double post.

---

## T-02 (High) - Lease termination does not release the field or parcel

**Evidence class:** source-verified.

`terminate_lease` marks the agreement terminated and filters its scheduled
items, but leaves the `leased` parcel in `state.land.parcels` and the
materialized field in `state.fields`
(`src/farmbench/tools/registry/leases.ts:2046-2130`). The day-185 renewal path
also only sets `terminated: true` (`lease-engine.ts:1640-1700`). No code path
removes lease-materialized fields or parcels on termination or lease end, and
`plant_field` does not check tenure
(`src/farmbench/tools/registry/field-work.ts:295-360`), so the tenant keeps
farming after rent stops. `sell_land` shows the correct release pattern:
it removes the parcel and its fields together (`leases.ts:1260-1290`).

**Fix:** on termination (and when a lease is not renewed), remove the lease's
materialized parcel and fields if no crop stand or active work order occupies
them, or mark possession ended and block new work orders on them. Reuse the
release helper used by `sell_land`.

**Positive regression:** after `terminate_lease`, `get_lease_status` shows the
lease terminated, the field is gone (or blocked), and `plant_field` on it is
refused with a clear enabling tool.
**Negative regression:** an unrelated owned parcel and its fields are
untouched, and a lease renewed on time keeps its field.

---

## T-03 (Medium) - Termination settlement advisory has no settlement tool

**Evidence class:** source-verified.

`terminate_lease` returns `settlementAdvisory` with `earlyTerminationCents`
and `improvementCompensationCents` and the note "published advisory settlement
values; no cash posts until an enabling tool settles the notice"
(`src/farmbench/tools/registry/leases.ts:2080-2130`). No tool settles them:
the two symbols appear nowhere else in `src` (grep). The tenant therefore
cannot collect prepaid-rent refund or improvement compensation.

**Fix:** add a `settle_lease_termination` action (or extend `settle_negotiated_lease`)
that posts the advisory once per lease with a ledger once key, or remove the
advisory and say the values are informational only.

**Positive regression:** calling the settlement tool after termination posts
exactly the advisory cash once and marks it settled.
**Negative regression:** a second call is a no-op, and termination without
settlement still stops future rent.

---

## T-04 (Low) - Payable wall overstates crop-share / flex obligations

**Evidence class:** source-verified.

`settle_crop_share` books the scheduled item with `amountCents` equal to the
gross revenue (crop-share) or the base annual rent (flex)
(`src/farmbench/tools/registry/leases.ts:1741-1745,1874-1880`), while the
landlord actually receives only the share/bonus-computed amount
(`src/farmbench/engine/lease-engine.ts#settleDueCropShare`, 1160-1300). The
payable wall lists the scheduled amount
(`obligations-night.ts:116-126`), so the tenant's upcoming obligation is
overstated.

**Fix:** store the landlord payable (or the settlement parameters) on the
scheduled item and have the wall project the settled share.

**Positive regression:** the wall shows the 50% landlord share for a crop-share
item, matching the Night settlement.
**Negative regression:** the full revenue still drives the settlement math and
the reservation release.

---

## F20-01 (re-verified resolved) - Crop-share item missing from the payable wall

**Evidence class:** source-verified.

Prior status said `settle_crop_share` schedules kind `crop_share_settlement`
that `PAYABLE_SCHEDULED_KINDS` omits. Current source has one shared constant:
`CROP_SHARE_SETTLEMENT_KIND = 'crop_share_settlement'`
(`src/farmbench/engine/lease-shared.ts:17`), re-exported as
`CROP_SHARE_KIND` (`lease-engine.ts:1119`) and included in
`PAYABLE_SCHEDULED_KINDS`
(`src/farmbench/engine/finance/obligations-night.ts:57-62`). The wall now
lists the item; the remaining inaccuracy is T-04.

## Verified strengths

- The standard opening is already a zero-owned-acre tenant farm
  (`scenario.ts:547-587`), so the persona is directly playable.
- Leased parcels materialize plantable fields (`leases.ts:520-535`).
- Fixed rent is exactly-once with a shortfall path to accounts payable
  (`obligations-night.ts:353-461`).
- Crop-share and flex settle through engine formulas with a reservation
  release on failure (`lease-engine.ts:1160-1400`).
- Notice day 185, auto-renewal with a missed-notice uplift and renegotiation
  recovery are coherent (`lease-engine.ts:687-724,1586-1710,1940-2020`).
- Leased land is not valued as owned, and remaining rent is a NAV liability
  (`scoring.ts:1524-1565`).
- Acreage filing and FSA spot checks are state-derived
  (`finance.ts:1810-1985`; `fsa.ts:100-140`).
