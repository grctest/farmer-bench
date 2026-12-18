# Stage 3 — Standing and gate

**Prompt stage:** check `buyerStanding` and `buyerChannelGate`; does low standing actually block or
shrink a channel?

**Stage verdict: PARTIAL.** A suspended band blocks the sale and the bands scale both premium and a
per-call cap, but the cap is not cumulative, the top band is unreachable in one year, and the
standing that prices the sale is not the standing the sale moves.

## What the docs intend

- `lat.md/marketing-channels.md` (Direct channels): the premium is the headline percentage scaled
  by standing; standing deltas are applied and clamped 0..100.
- `lat.md/community-welfare.md` (Community standing): standing is persisted and re-validated, not a
  caller label.
- `lat.md/enterprise-economics.md` (Apiary quality): `BUYER_BAND_PREMIUM_PCT` is "the single band
  table ... feeding both gate and sale, so they cannot disagree"; non-suspended bands clear up to
  `DEFAULT_BUYER_CHANNEL_LB` (500 lb) per sale.

## Traced reality

- `src/farmbench/engine/apiary-quality.ts#buyerStanding` (549–601) is a pure score from delivered
  and missed contracts, residue violations and years trading; it returns band, `premiumPct` and
  `inspectionFrequency`.
- `src/farmbench/engine/specialty-contracts.ts#derivedApiaryBuyerStanding` (136–168) is the
  state-derived writer used by `withDerivedApiaryStanding` (171–180), called from the live apiary
  Night tick (`bees.ts` 1905–1909).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` takes the worst
  persisted band and the worst of that against the derived band (1088–1113), then calls
  `buyerChannelGate` with capacity 2,000/500/100 lb for preferred/reliable/other (1114–1128).
- `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` (1015–1045) rejects `suspended`,
  caps `saleableLb` and derives the multiplier from the band table.
- The sale rejects when `saleableLb < quantity` (1141–1153), so a single oversized call is refused.

## What works

- `suspended` blocks the sale outright with `BUYER_SUSPENDED` before any inventory or cash move.
- Bands move the paid multiplier: watch 1.0, reliable 1.02, preferred 1.06 (probe-confirmed).
- Persisted bands can only downgrade the derived band, never upgrade a caller label (1102–1113).

## What is broken or missing for an AI agent

- **F1 The cap is per call, not a capacity.** No sale writes a daily/per-season counter; a 2,000 lb
  lot at the 100 lb watch cap can be sold as twenty 100 lb calls. The only cost of splitting is
  `spotSaleFrictionCents` per call (`markets.ts` 1095–1134). Compare
  `market-channels.ts#sell_direct`, which persists `directSales[key]` and `directSalesDay`
  (933–960, 1107–1112).
- **F2 The `preferred` band is unreachable in a 365-day run.** Score needs ≥ 85, but
  `yearsTrading` is `state.clock.yearIndex + 1` (`specialty-contracts.ts` 152), so year one caps the
  years term at 4 and the best possible score is 74 (`buyerStanding`, 567–586; probe-confirmed).
  The 6% premium and 2,000 lb cap are dead content in-season, and 2,000 lb also exceeds the maximum
  annual honey production of 30 colonies at 0.08 kg/day × ~180 days (≈950 lb).
- **F3 `premiumPct` is a shadow authority** (see `04-premium-field.md`): the sale re-derives the
  premium from the band instead of reading the persisted field.
- **F6b Four copies of the band ladder.** Thresholds 85/60/30 live in `apiary-quality.ts` 579–586,
  again in `registry-livestock-bees-actions.ts` 724–731, and the rank order is repeated in
  `registry-livestock-sales.ts` 1106–1111 and `bees.ts` 2183–2193.
- **F10 The sale moves the wrong counterparty.** `sellLivestockProduct` ends with
  `recordSaleReputation(state, 'processor', revenueCents)` (1499–1518), while the honey price came
  from the apiary-local band. Selling honey never improves the band that gates it; only pollination
  contracts and residue history move it (`derivedApiaryBuyerStanding`, 136–168).
- **F11b Empty-band default pays 0%.** When no colony has a persisted band, `buyerPremiumPct` is
  forced to 0 even when the authoritative band is `reliable` (2%) (`registry-livestock-sales.ts`
  1120–1121).
- **F11c Doc/code drift.** `enterprise-economics.md` says non-suspended bands clear 500 lb; the code
  uses 100/500/2,000 by band.

## Fix

- Persist a per-crop-year (or per-day) `honeyChannelSoldLb` keyed like `directSalesCounterKey`, decrement
  it in the gate and publish `remainingLb`; keep the all-or-nothing rejection.
- Let `yearsTrading` count settled apiary contracts or actual elapsed apiary seasons rather than
  `yearIndex + 1`, or lower the `preferred` threshold to a reachable score, so the top band is not
  decorative in a one-year run.
- Delete `premiumPct`/`inspectionFrequency` from the persisted standing or reconcile them with the
  band invariant; derive the premium only from `BUYER_BAND_PREMIUM_PCT`.
- Move the band thresholds and rank order into one exported helper and use it in all four call sites.
- Record the honey sale against an apiary buyer key that `getBuyerStanding`/`derivedApiaryBuyerStanding`
  reads, so reliable delivery is rewarded.
- When no persisted band exists, derive the premium from the authoritative band instead of forcing 0.

**Evidence:** source-verified plus the fixed-input probe (`watched` 54 → watch/0%, one delivered
contract 74 → reliable/2%, yearsTrading 9 → 90/preferred/6%; caps 100/500/2,000).
