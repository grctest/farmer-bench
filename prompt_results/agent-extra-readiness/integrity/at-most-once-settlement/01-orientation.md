# Stage 1 — Orientation

## Question

Which verified ecosystem records are eligible for a one-time credit payment?

## Intended contract

`lat.md/marketing-channels.md#Ecosystem markets`: ecosystem-credit payments are one-time per verified eligibility; `lat.md/finance-night.md#Lifecycle and household`: Night settles a verified record once.

## Evidence

- **Source-verified:** catalog programs are loaded (`run.catalog.ecosystemMarkets.programs`, probe count 3, first `eco-carbon-cover`); record shape in `state/advanced-systems-state.ts#EcosystemMarketRecordState:291-315` includes `status:'verified'`, `creditsIssued`, `endsYearIndex/endsDay`, `note`. `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents:563-571` computes `Math.round(credits × credit_price_cents)`. `ecosystemRecordExpired:434-446` gates term-end settlement; `ecosystemCreditsNavCents:391-400` excludes records noted `credits settled`.

## Verdict

**Works.** Eligibility is explicit in record status/term. No finding at this stage.
