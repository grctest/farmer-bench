# Stage 4 — Premium field

**Prompt stage:** inspect `BuyerStanding.premiumPct`; is it ever read by a price calculation, or only
computed and stored?

**Stage verdict: CONFIRMED SEAM.** It is computed, persisted and shown in one readout, but the honey
sale never reads it. The sale re-derives the premium from the band table. A second field on the same
record, `inspectionFrequency`, has no reader at all.

## What the docs intend

- `lat.md/enterprise-economics.md` (Apiary quality): `BUYER_BAND_PREMIUM_PCT` is the single band
  table feeding both gate and sale, "so they cannot disagree".
- `lat.md/scoring.md` (Settlement trust boundaries): standing is one accessor per buyer and prices
  come from persisted state.

## Traced reality

- Definition: `src/farmbench/engine/apiary-quality.ts#BuyerStanding` (503–508) with
  `premiumPct` and `inspectionFrequency`; computed in `buyerStanding` at 587–591.
- Persisted shape: `src/farmbench/engine/specialty-contracts.ts#ApiaryBuyerStandingState`
  (121–133) has optional `premiumPct` and `inspectionFrequency`; it is written by
  `withDerivedApiaryStanding` (171–180), whose live caller is the apiary Night tick (`bees.ts`
  1905–1909).
- Readers found:
  - `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesStanding` reads
    `effective.premiumPct` for a **readout quote** (`standingAdjustedQuoteCents`, 1650–1666).
  - `src/farmbench/tools/registry/foundation.ts#apiaryQuality` embeds it only in the no-prior branch
    (`get_apiary_quality`, 818–844).
  - No engine settlement path reads `entry.buyerStanding.premiumPct`.
- The honey sale instead does `buyerStandingPremiumPct(authoritativeBand)`
  (`registry-livestock-sales.ts` 1120–1121) and passes that into
  `apiary-quality.ts#buyerChannelGate` (1123–1128), which derives the multiplier at 1039.
- The invariant `assertApiaryDepth` validates score, band and counters but never `premiumPct` or
  `inspectionFrequency`, nor that band matches score (`invariants-livestock.ts` 674–696).

## What works

- The band label itself is a real authority: `buyerChannelGate` uses it, and the persisted band can
  only downgrade the derived one.

## What is broken or missing for an AI agent

- **F3 The field is a second authority with no settlement reader.** Because the persisted
  `premiumPct` is optional, unvalidated and independent of `band`, a save can carry
  `preferred` + `premiumPct: -15` or `watch` + `premiumPct: 6`; the honey sale pays the band value
  while the standing readout and the persisted record show another. The band and the paid premium
  can therefore disagree exactly as the prompt suspected.
- `inspectionFrequency` is computed and persisted but read nowhere in `src/` (grep: only its
  definition and the persisted type).
- The readout in `manageBeesStanding` re-derives the band from counters, so it cannot faithfully
  explain the persisted field either.

## Fix

- One authority: delete `premiumPct`/`inspectionFrequency` from `ApiaryBuyerStandingState` and every
  writer, and derive both from `BUYER_BAND_PREMIUM_PCT[band]` at read time. If they must stay,
  add an invariant `premiumPct === BUYER_BAND_PREMIUM_PCT[band]` and
  `band === bandForScore(score)`, and make `buyerChannelGate` read the field rather than the table.
- Make `buyerChannelGate` require a band and stop accepting an arbitrary `premiumPct` input, so no
  caller can inject a premium the band does not justify.

**Evidence:** source-verified; the field's only pricing-adjacent read is the readout at
`registry-livestock-bees-actions.ts` 1666, and the sale path at `registry-livestock-sales.ts`
1120–1128 never reads it.
