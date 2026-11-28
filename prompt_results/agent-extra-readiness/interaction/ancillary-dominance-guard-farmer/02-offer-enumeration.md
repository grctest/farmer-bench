# Stage 2 — Offer enumeration

Can the agent enumerate ancillary offers and invoke them repeatedly through the public tool surface under a fixed seed?

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income`: neighbour-authored offers via `quote_custom_job`/`accept_custom_job` and `record_ancillary_income`.

## Source-verified

- `observe-views.ts#customHire:1100-1109` publishes `offers[]` with `offerId`, `rateCents`, `units`, `licenceRequired`, `enablingTool: 'record_ancillary_income'`. **[source-verified]**
- `tools/registry/finance.ts:1953` registers `record_ancillary_income` (phase M/A/E); repeated calls settle against `capPhase`/`capDay`/`recordedThisPhaseCents` (`:2142-2155`, `:2347-2355`). **[source-verified]**

## Verdict

**Works.** Offers are visible and calls are repeatable with cumulative phase accounting. No finding on this stage.
