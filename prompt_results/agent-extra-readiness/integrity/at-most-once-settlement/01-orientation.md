# Stage 1 — Orientation

Question: which verified ecosystem records are eligible for a one-time credit payment?

## What works

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled` defines eligibility as "not yet settled": no typed `settledYearIndex`/`settledDay` and no legacy `note: 'credits settled'` (source-verified, lines 359–373).
- `src/farmbench/engine/financial-lifecycle.ts` settles only records that are `expired` by contract date and `status === 'verified'`; the explicit tool `settle_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts` order 125) requires `status === 'verified'` and not settled (lines 2206–2265).
- Credits are issued by `verifyEcosystemCredits` and the settlement quote is persisted (`settlementQuoteCents`).

## What is broken or missing

- The two paths have different eligibility windows (tool: any verified record; Night: only once the contract has expired), which is intentional but means a record can be paid by the tool before the Night would have paid it.

## Evidence

- Source-verified: `ecosystem-markets.ts` lines 359–373; `financial-lifecycle.ts` lines 245–300; `advanced-systems.ts` lines 2206–2265.
