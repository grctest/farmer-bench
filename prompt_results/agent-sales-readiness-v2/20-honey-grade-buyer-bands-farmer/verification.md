# Verification

## Fixed evidence setup

- Seed 42 (brief); prompt persona suggests `--seed 1`.
- Current ruleset, standard diversified farm, 365 days.
- No harness, `bun test` or lat CLI was run. Runtime behaviour is **not re-probed**.

## Verified in source

- `honeyGrade` (`apiary-quality.ts:128-180`) and `honeyGradeFromHiveState` (691-710).
- Sale quality multiplier (`registry-livestock-sales.ts:197-215, 555-583, 1102-1109`).
- `buyerStanding` (`apiary-quality.ts:497-549`) and `BUYER_BAND_PREMIUM_PCT` (463-470).
- `buyerChannelGate` (`apiary-quality.ts:963-993`) and sale band/cap enforcement
  (`registry-livestock-sales.ts:970-1034`).
- Observation of honey grade/premium (`observe-views.ts:1185-1224`) and standing (1245-1246).
- Caller price/quality rejection (`registry-livestock-sales.ts:411-447`).

## Could not verify

- Exact seeded honey revenue across bands (no run).
- Whether the 0.5 suspended multiplier is intentional stock-dump pricing.

## Queries

- `grep honeyGrade|buyerStanding|buyerChannelGate|premiumPct|honeyQualityMultiplier`
- `grep DEFAULT_BUYER_CHANNEL_LB`
- Reads of `apiary-quality.ts`, `registry-livestock-sales.ts`, `observe-views.ts`,
  `market-channels.ts`, `scoring.ts`.

## Enhancement pass

### Re-verified (source-verified)

- `BuyerStanding.premiumPct` is written at `apiary-quality.ts:454, 535-539` and is read nowhere:
  the sale recomputes at `registry-livestock-sales.ts:1001-1008`, the observation at
  `observe-views.ts:1220-1222`, and the standing readout at
  `registry-livestock-bees-actions.ts:1636-1652` passes a freshly derived value.
- `buyerChannelGate` suspended return `priceMultiplier: 0.5` (`apiary-quality.ts:972-979`) vs
  `BUYER_BAND_PREMIUM_PCT.suspended = -15` (`:463-470`); unreachable because the sale returns on
  `allowed: false` (`registry-livestock-sales.ts:1010-1021`).
- Sale band/cap table `registry-livestock-sales.ts:970-1009`; caps 2000/500/100 at `:995-1000`;
  `DEFAULT_BUYER_CHANNEL_LB = 500` at `apiary-quality.ts:26`, used at `:981` and
  `registry-apiary-upkeep.ts:308`.
- `honeyQualityMultiplier` (`registry-livestock-sales.ts:197-215`) -> `:555-556, 575-583` ->
  `:1102-1109`; `honeyGate.priceMultiplier` applied at `:1106`.
- Caller price/quality rejection: `registry-livestock-sales.ts:408-447`.

### What could not be re-verified

- Exact seeded honey revenue across bands and the 365-day cash/NAV contribution: runtime not
  re-probed (no dispatcher probe is authorized; fixed setup would be seed 42, current ruleset,
  "standard diversified farm", 365 days).
- Whether the 0.5 suspended multiplier is intentional stock-dump pricing remains a design
  question, not a source question.

### Queries used

- `grep premiumPct` (include `*.ts`), `grep DEFAULT_BUYER_CHANNEL_LB` (include `*.ts`)
- Reads of `apiary-quality.ts`, `registry-livestock-sales.ts`, `observe-views.ts`,
  `registry-livestock-bees-actions.ts`.

### Evidence-class summary

- Source-verified: F20-1, F20-2, F20-3.
- Committed-artifact: none used.
- Runtime-probed: none.
- Historical: none.
- Stale references: none.
