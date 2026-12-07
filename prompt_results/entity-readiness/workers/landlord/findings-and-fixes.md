# Landlord findings

Ranked Critical / High / Medium / Low. No Critical or High findings were established from source.

## LL-01 — Prompt premise "no named landlord ID exists" is false
- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/lease-shared.ts:11` `NAMED_LANDLORD_ID = 'landlord-hansen'`;
  `src/farmbench/catalog/data/community/landlords.json:5-8` row
  `{ id:'landlord-hansen', name:'Hansen Family Farm Lessor', acres:40 }`;
  `src/farmbench/engine/reputation.ts:173` `landlordReputationKey` resolves the abstract key to it.
- **Why it matters:** the audit brief says to critically confirm the absence of a named landlord and
  to flag it as a material reachability gap. Current source ships a named lessor, so reporting the
  gap would be a false finding. The real state is better than the premise.
- **Fix:** correct the audit brief/docs to state that `landlord-hansen` is the named lessor and that
  `COUNTERPARTY.landlord` resolves to it via `landlordReputationKey`.
- **Positive regression:** `get_reputation` for the landlord resolves to the `landlord-hansen` row
  when a lease names it.
- **Negative regression:** with no leases, the abstract `landlord` key still resolves and never
  throws.

## LL-02 — Exact negotiation profile confirmed (not a defect)
- **Severity:** n/a (verified)
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/catalog/data/negotiation/profiles.json:35-48`:
  `max_rounds:5`, `initial_concession_pct:1`, `per_round_concession_pct:1`,
  `relationship_weight_pct:35`, `reservation_spread_pct:8`, `expiry_days:14`,
  `counterparty_kind:'landlord'`.
- **Why it matters:** the prompt's stage-4 parameters are correct in current source.

## LL-03 — Lease-form differentiation not fully verified
- **Severity:** Low
- **Evidence:** source-verified (fixed/flex/crop-share) / not re-verified (grazing)
- **File/symbol:** `src/farmbench/engine/lease-engine.ts:505-585` distinguishes fixed, flex and
  crop-share; a distinct pasture/grazing form affecting land state was not traced.
- **Why it matters:** the prompt claims all four forms are distinct and settle differently.
- **Fix:** either confirm and document the grazing form's land-state settlement, or correct the docs
  to the forms actually implemented.
- **Positive regression:** a grazing lease produces a different settled amount and land state than
  fixed cash rent on the same field.
- **Negative regression:** two lease forms on identical inputs cannot collapse to the same cash amount.

## Verified, not defects
- `COUNTERPARTY.landlord` (`reputation.ts:29`), `landlordReputationKey` (`reputation.ts:173`),
  `landlordStandingDelta` (`lease-shared.ts:52`), `leaseRentMultiplier` (`lease-engine.ts:686`),
  notice day 185 (`lease-shared.ts:14`).
