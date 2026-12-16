# Findings and fixes

## FL-1 (prior High) — High — A lease created after an installment day never pays that year's rent
- **Owner:** `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (350; `LEASE_RENT_DAYS = [1, 215]` at line 59), `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents` (441).
- **Evidence (source-verified):** the pass acts only when `clock.day === 1 || clock.day === 215`. A lease created on day 216 has no scheduled row and no catch-up, so the day-215 installment is never charged; `get_lease_status` publishes pending settlements/next due dates, not an overdue installment.
- **Impact:** a tenant can take a lease after day 215 and farm rent-free until day 1 of the next year - a large, silent economic hole.
- **Fix:** schedule installments at lease creation (scheduled `lease_payment` rows) and have `leaseRentNight` pay any due-but-unpaid row (overdue flag), or charge the remaining installment share at creation. Publish overdue installments in `get_lease_status`.
- **Positive regression:** create a lease on day 216 → the day-215-equivalent obligation is either paid immediately or shown overdue and settled at the next Night.
- **Negative regression:** a lease created on day 10 keeps the two-installment schedule unchanged.

## FL-2 (prior Medium) — Medium — Unbounded renegotiations
- **Owner:** `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` (999).
- **Evidence (source-verified):** no per-lease/per-year request cap or cooling-off; each accepted request can re-price rent and move landlord standing.
- **Fix:** persist one decided request per lease per year (or a cooldown) and reject a second open request.
- **Positive regression:** second request in the same year is refused with a specific code.
- **Negative regression:** next year's request is accepted.

## FL-5 (prior Medium) — Medium — Payable wall misstates share obligations
- **Owner:** `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS`/`upcomingObligationItems`; producers `src/farmbench/tools/registry/leases.ts` lines 1727 (flex) and 1860 (crop-share).
- **Evidence (source-verified):** crop-share scheduled `amountCents = revenueCents` (gross) while the landlord receives `landlordCents` (50%); flex scheduled `amountCents = annualRentCents` while the landlord can receive more (`max(settlement, annualRent)`).
- **Impact:** forward cash planning overstates crop-share payables 2× and understates flex payables.
- **Fix:** store the landlord-side amount on the scheduled item (or a `settlementAmountCents` field) and have the wall read that.
- **Positive regression:** a 50/50 share of 10,000c revenue shows 5,000c on the wall and settles 5,000c.
- **Negative regression:** fixed lease installments are unchanged.

## FL-4 (prior Low) — Low — Legacy notice key still written
- **Owner:** notice writers in `src/farmbench/engine/lease-engine.ts`.
- **Evidence (source-verified):** the year-stamped key wins, but the legacy 3-segment key is still appended, leaving two keys for one notice.
- **Fix:** write only the year-stamped key and migrate/ignore the legacy one on read.
- **Positive regression:** one notice yields one key.
- **Negative regression:** an old save's legacy key is still honoured.

## FL-3 (prior Low) — Low — Lease id reuse
- **Owner:** `#leaseIdentityConflict` / `#nextLeaseSequenceId`.
- **Evidence (source-verified):** the conflict guard rejects a duplicate id and a second active lease on the same parcel, but a caller-supplied id that collides with a terminated lease is not necessarily rejected.
- **Fix:** check ids across all agreements including terminated, or always use the sequence id.
- **Positive regression:** reusing a terminated lease id is refused.
- **Negative regression:** a fresh id works.

## FL-6 (prior Low) — Low — `lease_pasture` discards caller values silently
- **Owner:** `lease_pasture` handler; `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`.
- **Evidence (source-verified):** caller rates are clamped and caller acres are replaced by the bound field's acres, yet `ignoredArgs` is empty.
- **Fix:** echo every discarded/clamped key (and the applied value) in `ignoredArgs`.
- **Positive regression:** an oversized acre claim is echoed as ignored with the bound acres reported.
- **Negative regression:** exact inputs echo nothing.
