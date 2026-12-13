# Stage 4 - Ecosystem value

Question: check `ecosystemNavCents`; does it enter NAV with a real realization path?

## Evidence chain

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` (`ecosystem-markets.ts:773-783`) = verified records' `creditsIssued × program.credit_price_cents` minus `registryFeeCents`, or 0 when not verified.
- NAV entry: `defaultEcosystemCreditsCents` is the default pricer (`scoring.ts:306, 332`), which calls `ecosystemCreditsNavCents` (`ecosystem-markets.ts:582-600`), filtering out settled records via `ecosystemCreditsSettled`. The bucket takes the 0.5 forced haircut (`FORCED_LIQUIDATION_HAIRCUTS.ecosystemCredits`, `scoring.ts:1100-1101`).
- Realization: `settle_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts:2134-2207`) pays `ecosystemCreditPaymentCents` as `other_income` cash and marks the record `note: 'credits settled'`.
- Verification and enrollment tools: `verify_ecosystem_credits` (`advanced-systems.ts:2052`) and the enrollment path; permanence clawback is `ecosystemPermanenceClawback` (`ecosystem-markets.ts:785-833`).

## What works

The credits are realizable: a verified record pays cash at the published programme price, and the NAV bucket excludes settled records so cash and NAV do not double count. The forced haircut (0.5) is conservative relative to the par settlement.

## What is broken or missing

- **The per-record status readout double counts settled credits.** `get_ecosystem_status` maps each record with `navCents: ecosystemNavCents(record, program)` (`advanced-systems.ts:295-305`) without the `ecosystemCreditsSettled` filter that the NAV bucket uses, so a settled record still shows a NAV value in the report and `totalNavCents` sums it. The actual NAV bucket is correct; the readout is wrong.
- Settling leaves `status: 'verified'` and only changes a free-text `note` (`advanced-systems.ts:2210`), so every other consumer must remember to check the note. A structured `settledAt`/`settledCents` would be safer.
- The forced haircut 0.5 is a policy number, not a buyer quote; there is no secondary market for these credits in the model.

## Agent impact

An agent reading the status report will think it still holds NAV after it has been paid.

## Fix

Use `ecosystemCreditsNavCents` (or the settled filter) in the status mapping, and persist `settledYearIndex/settledDay/settledCents` on the record instead of a note string.
