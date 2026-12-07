# Stages 3–4: growing/perennial and ecosystem value

## Stage 3 — Growing and perennial value

**Verdict: partial (NAV-only, indirect realization).**

- `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts:47-72`) returns 0 for failed or non-annual stands, prices biological yield × acres × net price, and multiplies repeat-cut flowers by remaining cuts.
- `perennialStandValueCents` (`:75-103`) values remaining stand life × annual net return × 0.5, capped at establishment cost.
- Callers: `scoring.ts` `cropAssetValues` (`:1190-1220`), `zone-observability.ts:175-200`, `realism/zone-nav.ts:60-67`. **No sale outlet consumes them.** They enter NAV and are haircut at 0.85 in the forced basis (`FORCED_LIQUIDATION_HAIRCUTS.growing/perennial`, `:805-806`), but are only realized economically when the crop is harvested into inventory and sold. A standing crop cannot be sold directly through the public tools I traced.

## Stage 4 — Ecosystem value (`ecosystemNavCents`)

**Verdict: functional with an audit caveat.**

`ecosystemNavCents(record, program)` (`src/farmbench/engine/ecosystem-markets.ts:772-781`) counts only `verified` records as `creditPayment − registryFee`. It is summed into the NAV `ecosystemCredits` bucket (`ecosystem-markets.ts:596`; `scoring.ts:612-614`). The payment/cash helper `ecosystemCreditPaymentCents` is used for quotes and clawback math (`:398,486,797,814`), not a same-season cash posting I could find, so there is no confirmed cash-plus-NAV double count. Both `ecosystemCredits` and the duplicate audit field `ecosystemCreditsNavCents` receive the 0.5 forced haircut, but `total` adds the bucket once (`scoring.ts:696-697`, `:718`), so no double count inside NAV.

The realization path is `verifyEcosystemCredits` → records; the haircut (0.5) is a policy estimate of what a forced sale of credits would fetch, not a measured market outcome.
