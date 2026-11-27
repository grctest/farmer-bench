# Stage 7 — Channel access

The agent needs decertification to close premium channels, not merely relabel them. **Partly works:** the `food_hub` channel is genuinely gated on certification, but certification has no effect on buyer standing or terms, so the "channel access" payoff is narrow.

## What works

- `marketChannelsToolEntries` gates `food_hub`/certified channels on `requires_certification` and the active certificate list (`src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`); the certification outcome from `resolveCertificationSale` is applied at `:559` and the premium is echoed at `:676`. [[lat.md/marketing-channels#Direct channels]]
- `activeCertifications` skips suspended/expired applications (`src/farmbench/engine/certifications.ts:137-160`), so a failed audit genuinely removes the certificate from the channel gate as well as from price.
- `certificationCoversCrop` bounds a certificate to its crop ids, with `'*'` covering all (`:126-134`), so channel access is product-specific where the catalog says so.
- Direct-channel volume and standing constraints are live (`directCapacityRemaining`, `directLabourCostCents`, `deliveryWindowStandingDelta` in `src/farmbench/engine/direct-channels.ts`). [[lat.md/marketing-channels#Direct channels]]

## What is broken or missing for an AI agent

- **F-04:** neither `src/farmbench/engine/reputation.ts` nor `community.ts` references certification; `reputationPriceMultiplier` (`reputation.ts#reputationPriceMultiplier`, used by `settledLotPriceCents:123-137`) prices sale history only. Decertification earns no standing penalty and certification earns no better terms.
- **F-01:** because re-application is blocked after a failed audit, a closed channel stays closed for the rest of the run; there is no "recover standing and regain access" loop.
- The observation slice does not map certificates to the channels they unlock, so an agent cannot plan which route to use before selling (Stage 1).

## How to fix

1. Add a `certificationStandingDelta` on record-complete certified sales and a negative delta on failed audits, applied in `sell_direct` and `applyCertificationInspection`. [[lat.md/community-welfare#Counterparty reputation]]
2. Publish a `premiumChannels` hint in `Observation` from the catalog's `requires_certification` fields with enabling tools.
3. Make reinstatement reachable (F-01) so channel access can be regained. [[lat.md/marketing-channels#Direct channels]]

## Evidence

`src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries:559,676`; `src/farmbench/engine/certifications.ts:126-160`; `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`; `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`; `src/farmbench/engine/market-sale-paths.ts:123-137`. Probe unavailable (shared-mount EIO).
