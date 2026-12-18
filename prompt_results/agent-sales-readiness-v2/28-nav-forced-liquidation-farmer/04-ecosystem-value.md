# Stage 4 — Ecosystem value (`ecosystemNavCents`)

**Question:** does ecosystem credit enter NAV with a real realization path?

**Status: WORKS WITH CAVEATS.** This is the strongest bucket in the audit: verified credits are
state-backed, carried in NAV while unsettled, and settle to cash through a registered tool or the
expiry Night pass. The NAV number is not exactly the settlement number, and the contingent clawback
is not carried.

## What the design says

- `lat.md/marketing-channels.md` (Ecosystem markets): rates are 0.35 carbon, 12 water-quality,
  1 biodiversity and 8 nitrogen credits per acre-year, reduced by measurement uncertainty; the
  catalog term can be shortened to one year so settlement is reachable in a season;
  `ecosystemNavCents` counts only verified records, net of the registry fee, and
  `ecosystemPendingClawbackCents` projects liability without mutating state.
- `lat.md/scoring.md`: `ecosystemCredits` is a NAV bucket with a 0.5 forced haircut.

## What the code does

- `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` is the integrity path:
  evidence must resolve to a real field, match filed operations, pass practice eligibility, field-year
  stacking and CRP conflict checks, and settle at most once per field-year (`hasLedgerOnceKey` on
  `ecosystemSettlementOnceKey`).
- `#ecosystemCreditsNavCents` sums `ecosystemNavCents` for records that are `verified`, not settled
  and not already paid in the ledger.
- `#ecosystemNavCents` = programme payment (`ecosystemCreditPaymentCents(program, creditsIssued)`)
  minus `registryFeeCents`; `#ecosystemSettlementCents` (used by settlement) is the programme payment
  with **no fee subtraction**.
- `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool` posts
  `cash` debit / `other_income` credit for the full payment behind the shared once key;
  `#verifyEcosystemTool` is the agent verify path; `#enrollEcosystemTool` is the enrollment path.
- `ecosystem-markets.ts#expireEcosystemRecordsForState` is the Night auto-settlement: at contract end,
  a verified record is paid at its fixed verification quote and marked settled.
- `scoring.ts#defaultEcosystemCreditsCents` uses `ecosystemCreditsNavCents(state, programs)` when a
  catalog pricer is supplied, otherwise falls back to `settlementQuoteCents − registryFeeCents`
  carried on the record.

## What works

- The loop is real end to end: enroll → verify (state evidence) → NAV carries the credit → settle (tool
  or expiry) → cash and `other_income` post, with ledger once keys preventing a double pay.
- NAV excludes settled records and records already paid in the ledger, so cash and NAV do not double
  count.
- The one-year contract (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`) makes settlement reachable inside the
  365-day horizon, and the expiry pass settles even without the ecosystem catalog option.
- Stacking/duplicate guards, CRP conflict checks and a read-only pending-clawback projection exist.

## What is broken or missing for an AI agent

1. **NAV double-deducts the registry fee** (`F8`). Enrollment already pays `feeCents` in cash
   (`enrollEcosystemTool` posts the fee), and `ecosystemNavCents` subtracts the same fee again from
   the credit value. Until settlement, NAV is understated by the fee; settlement then pays the full
   amount and NAV rises by the fee for no economic reason.
2. **The 2× permanence clawback is not carried in NAV** (`F8`).
   `ecosystemPermanenceClawback` can return `paid × 2` on a permanence breach, but
   `ecosystemPendingClawbackCents` is read-only (status tool) and no NAV bucket carries the
   contingent liability.
3. **Three different numbers for one record**: holding NAV = payment − fee; forced NAV = 0.5 × that;
   settlement = full payment. The 0.5 haircut is far below the actual one-year settlement path, which
   pays 1.0 at expiry.
4. **Catalog price vs stored quote can disagree.** In a run `computeNav` uses `defaultPricers`, which
   has no `ecosystemPrograms`, so the NAV fallback reads the quote fixed at verification; settlement
   reads the live catalog price (`ecosystemSettlementCents(record, program)`). A catalog price change
   between verify and settle moves one but not the other.

## How to fix

- Stop subtracting `registryFeeCents` in `ecosystemNavCents` once the fee has been paid; or add the
  fee back as a prepaid/asset if it is meant to be recoverable.
- Add a signed NAV component for pending clawback (or document that the benchmark deliberately
  ignores it and exclude it from the "net" claim).
- Use one pricing authority for NAV and settlement (either both the stored verification quote or both
  the live catalog price).
- Calibrate the forced haircut to the actual settlement path (at least 1.0 for a one-year contract
  that auto-settles at expiry), or explain why a verified government-style credit should be marked at
  half.

## Evidence

- source-verified: `ecosystem-markets.ts#ecosystemCreditsNavCents`, `#ecosystemNavCents`, `#ecosystemSettlementCents`, `#verifyEcosystemCreditsFromState`, `#expireEcosystemRecordsForState`, `#ecosystemPermanenceClawback`, `#ecosystemPendingClawbackCents`; `advanced-systems.ts#settleEcosystemTool`, `#verifyEcosystemTool`, `#enrollEcosystemTool`; `scoring.ts#defaultEcosystemCreditsCents`, `#FORCED_LIQUIDATION_HAIRCUTS`.
- committed-artifact: `energy_biogas_ecosystem_credits` mechanic scenario reports +202,544c profit with `settle_ecosystem_credits` among its tool calls (mixed with digester steps, so not attributable to the credit alone).
