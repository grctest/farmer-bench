# Stage 3 - Payment

- Status: **works** for the manual sale; the amount is engine-derived and posts to cash once.
- Evidence: source-verified; one pure-function probe of the NAV effect.

## What works

- `settle_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool`, lines 2294-2396) requires a `verified` record (line 2311), rejects an already-marked record (line 2314), rejects a CRP conflict (lines 2317-2335), resolves the program from the catalog (lines 2336-2345), checks the field-year once key (lines 2347-2350), and posts `cash` debit / `other_income` credit for the engine quote (lines 2355-2372). It then writes the shared settlement marker (line 2373) and returns the payment.
- `ecosystemCreditPaymentCents` prices `credits x program.credit_price_cents` from catalog data (`ecosystem-markets.ts`, lines 931-939); no tool reads a caller price. Caller price aliases are stripped from generated schemas (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, lines 1401-1420, filtering `REJECTED_PRICE_ARG_KEYS` lines 752-762) and, when supplied, are echoed as `ignoredArgs` by `validateToolArgs`/`ECHOED_SOURCE_ARG_KEYS` (`src/farmbench/runner/tool-validation.ts`, lines 112-116 and 252-327). The settle handler reads only `recordId`.
- The once key is a real ledger guard: `postLedgerEntry` returns the ledger unchanged when the key already exists (`src/farmbench/engine/ledger.ts`, lines 169-174), and `hasLedgerOnceKey` reads the same journal (lines 270-275).
- Before settlement the value is a NAV asset: `ecosystemCreditsNavCents` counts verified, unsettled records that have no once key (`ecosystem-markets.ts`, lines 747-766), and `ecosystemNavCents` returns 0 once settled (lines 942-951).

## What is broken or missing for an AI agent

1. **No receivable is booked.** The verified credit exists only as a NAV bucket; there is no ledger asset or receivable account until cash is posted. That is an acceptable design, but it means a settled-versus-accrued reconciliation is impossible from the ledger alone.
2. **The registry fee is subtracted twice.** The fee is paid in cash at enrollment (debit `professional_fees` / credit `cash`, `advanced-systems.ts` lines 2145-2164; `programs.ts` lines 1663-1682) and then subtracted again from the credit asset in `ecosystemNavCents` (lines 942-951). Pure-function probe (`bun -e`, no simulation): a 40-acre carbon record with 14 credits at 1,800c and a 14,000c fee reports `navUnsettled = 11,200` while the gross credit is 25,200 and the fee is already an expense. Settling jumps NAV up by the fee because cash rises by the gross payment while the net bucket disappears.
3. **The read tool can disagree with the score.** `get_ecosystem_markets` prices `navCents` from the current program price and ignores the once key (`advanced-systems.ts` lines 326-330), while the scored bucket uses the verification quote fallback and excludes once-keyed records. A field-year settled by another record would show NAV in the read but zero in the score.
4. **Settlement ignores contract state.** `settle_ecosystem_credits` pays at any day after verification, before the contract ends; the contract-end deadline is not a prerequisite. That is convenient in-season but means the "sale at contract end" model in the docs is only one of the ways value moves.

## Fix

- Decide one valuation: either carry the credit at gross (the fee is already expensed) or book the fee as a prepaid asset at enrollment. Probe says the current net-of-fee value understates NAV by exactly the registry fee.
- Make `get_ecosystem_markets.navCents` call the same `ecosystemCreditsNavCents` filter (including `hasLedgerOnceKey`) so the read and the score cannot diverge.
- If a receivable is wanted, post `accounts_receivable` at verification and reverse it at settlement; otherwise document the NAV-bucket-only model in the tool description.
