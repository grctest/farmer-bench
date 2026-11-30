# Findings and fixes (cover mix)

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| High | 2 | F-H1, F-H2 |
| Medium | 2 | F-M1, F-M2 |
| Low | 1 | F-L1 |

## High

### F-H1 — Null-price refusal branch unconfirmed; no-mint rests on catalog null, not a verified gate
- Finding: `cover_mix` pins `base_price` null (committed-artifact), and no harvest lot path for `cover_crop` exists in grain handling, but the explicit refusal branch inside `settledLotPriceCents`/`buildSettlementTicket` for a null-price lot was not confirmed by caller in this audit. The anti-mint posture is therefore catalog-anchored, not gate-verified.
- Fix: add an explicit null-price guard in `settledLotPriceCents` (return zero/refuse) with a regression, or document the catalog-null as the sole control. Exact file/symbol: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- Positive regression: terminate lawfully at the right stage and assert the single 5,000¢/ac credit posts once with no lot minted.
- Negative regression: route a cover-mix lot through every sale/donation/insurance/collateral outlet and assert zero cash and no minted lot anywhere.

### F-H2 — Service-credit field-year watermark against double-claim unconfirmed
- Finding: `soilServiceCreditCents` (`src/farmbench/engine/scoring.ts`) is a verified reader, but the once-per-field-year watermark write and its duplicate-termination/replay guard were not confirmed by caller in this audit. A second claim, reflection retry, or year rollover could re-issue the credit.
- Fix: add a persisted per-field-year watermark checked before posting, with idempotent completion. Exact file/symbol: `src/farmbench/engine/scoring.ts#soilServiceCreditCents`.
- Positive regression: earn the credit once and assert the watermark blocks a second claim in the same field-year.
- Negative regression: duplicate the termination completion and replay the run, asserting exactly one credit posts.

## Medium

### F-M1 — Premature-grazing domain outcome unconfirmed (no-herd seam)
- Finding: `grazeCoverCrop` (`src/farmbench/engine/intercropping.ts`) is a verified handler, but the graze-before-biomass outcome — no N credit plus a live domain-gate check, including the no-herd seam flagged in the prompt — was not confirmed in this audit.
- Fix: wire or document the graze precondition (biomass threshold plus herd-domain check) with an enabling-tool alert. Exact file/symbol: `src/farmbench/engine/intercropping.ts#grazeCoverCrop`.
- Positive regression: graze at real biomass with a herd and assert the lawful outcome posts once.
- Negative regression: graze before biomass (or without a herd) and assert no N credit and a disclosed refusal, not silent acceptance.

### F-M2 — Residue-removal settlement caller unconfirmed
- Finding: removing rather than returning biomass should forfeit N/mineralisation and weed-pressure effects, but no residue-removal settlement caller was confirmed in this audit.
- Fix: wire residue fate into `coverCropNitrogenCredit` settlement or document the gap. Exact file/symbol: `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`.
- Positive regression: return residue and assert the full N/weed legacy posts once.
- Negative regression: remove residue and assert the N/quality/weed effects are lost rather than silently granted.

## Low

### F-L1 — `traceabilityComplete` cover-mix caller unconfirmed
- Finding: the food-safety traceability hook listed in the prompt has no confirmed cover-mix caller in this audit's verified set.
- Fix: wire the hook into the (non)sale path or remove it from the prompt's anchor list. Exact file/symbol: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (live path).
- Positive regression: complete a lawful cover year and assert traceability state is consistent.
- Negative regression: attempt a cover-lot bypass and assert the same traceability truth blocks it.

## Verified as current (not findings)

- 750 GDD at 0/25 °C, Sep 1–Oct 5, 70/16/7 lb/ac blend, `INTERSEED` true, 38 lb/ac N, 5,000¢/ac service credit, `base_price` null — committed-artifact.
- `INTERCROP_PROFILES`, `terminateIntercrop`, `grazeCoverCrop`, `intercropFactor`, `intercropAlerts` — source-verified.
- `COVER_TERMINATION_CROP_IDS` includes `cover_mix` — source-verified.
- `coverCropNitrogenCredit`, `advanceWeedSeedbank`, `soilServiceCreditCents`, `rotationQualityCreditEligibleSuccessor`, `rotationPathogenPressure` — source-verified.
- `postLedgerEntry` once-only posting; `computeNav` / `forcedLiquidationNav`; `assertStateInvariants` — source-verified.
