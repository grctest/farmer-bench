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
- Re-verified: `lease-shared.ts:11`; `catalog/data/community/landlords.json:5-8`; `reputation.ts:173-186` (source-verified).

## LL-02 — Exact negotiation profile confirmed (not a defect)
- **Severity:** n/a (verified)
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/catalog/data/negotiation/profiles.json:35-48`:
  `max_rounds:5`, `initial_concession_pct:1`, `per_round_concession_pct:1`,
  `relationship_weight_pct:35`, `reservation_spread_pct:8`, `expiry_days:14`,
  `counterparty_kind:'landlord'`.
- **Why it matters:** the prompt's stage-4 parameters are correct in current source.
- Re-verified: `profiles.json:34-48` - all seven documented values match (source-verified).

## LL-03 (Low, corrected) — Lease-form differentiation not fully verified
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
- **Correction (enhancement pass):** grazing was traced. `lease_pasture` (`src/farmbench/tools/registry/leases.ts:1195-1384`) is a distinct selectable lease form priced per acre or per AUM (`grazingLeaseCents`), binds `pastureFieldId`, and sets `pastureAcres`/`forageKgHa` on the field (`:1374-1383`). Cash settlement intentionally shares the fixed branch (`src/farmbench/engine/lease-engine.ts:44-48`, `:557-562`), but the `annualRentCents` handed to it is already the grazing per-AUM/per-acre price, so forms do not collapse to the same amount. The remaining gap is only that grazing settlement has no outcome beyond the priced rent. Severity stays Low.

## Verified, not defects
- `COUNTERPARTY.landlord` (`reputation.ts:29`), `landlordReputationKey` (`reputation.ts:173`),
  `landlordStandingDelta` (`lease-shared.ts:52`), `leaseRentMultiplier` (`lease-engine.ts:686`),
  notice day 185 (`lease-shared.ts:14`).

---

## New findings (enhancement pass)

## NEW-01 (Medium) Renewal standing delta is a cash-solvency proxy, not rent-payment conduct

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `renewLeasesOnNoticeDay` calls `landlordStandingDelta(next.finance.cashCents >= 0, !agreement.terminated)` (`src/farmbench/engine/lease-engine.ts:1424-1429`). Terminated leases are skipped at `:1405-1406`, so the second argument is always `true`; the result is `+1` whenever cash is non-negative and `0` otherwise, never `-1` (`src/farmbench/engine/lease-shared.ts:52-59`). Actual rent shortfalls post a payable and dock `-4` in the Night rent pass (`src/farmbench/engine/finance/obligations-night.ts:352-418`).
- **Why it matters:** landlord standing at renewal follows the day-185 cash balance, not whether rent was paid. A tenant who short-paid both installments (payable posted) but holds non-negative cash still earns the `+1` renewal bonus, while a tenant with a temporary negative balance and a clean rent record earns nothing. The `paidOnTime`/`fulfilledLeaseObligations` parameters receive values they were not designed for, and the documented `-1` branch is unreachable at renewal.
- **Exact fix:** derive `paidOnTime` from the absence of uncovered `lease_rent:<leaseId>:<day>` obligations/payables for that lease and `fulfilledLeaseObligations` from the lease's real compliance state (not `!terminated`), or move the `landlordStandingDelta` call into the rent pass where the shortfall is known.
- **Regression scenarios:**
  - *Positive:* a lease with an unpaid installment gets `0` or `-1` at renewal even while cash is positive.
  - *Negative:* a lease with both installments paid on time and no conservation breach still gets `+1`.
- **Cross-report note:** the same shared path is recorded canonically as `landlord-hansen` NEW-01; fix once in `lease-engine.ts`.

## Fix assessments (enhancement pass)

- LL-01: Valid as written (documentation correction only; the code already ships the named lessor).
- LL-02: No fix needed (verified, not a defect).
- LL-03: Already implemented for grazing (`lease_pasture`); the remaining action is documenting it,
  not adding a form.
- NEW-01: Valid as written; fix once in the shared `lease-engine.ts` path (collides with
  `landlord-hansen` NEW-01 - one fix serves both reports).

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| LL-01 | Confirmed (Medium) - named lessor exists; prompt premise false |
| LL-02 | Confirmed (verified, not a defect) - `profiles.json:34-48` |
| LL-03 | Corrected (Low) - grazing form traced to `lease_pasture` |
| NEW-01 | New (Medium) - renewal standing delta proxy; canonical entry `landlord-hansen` NEW-01 |

Counts: **confirmed 2 / corrected 1 / invalidated 0 / new 1**. Runtime not re-probed; all
dispositions are source-verified.
