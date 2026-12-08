# Verification — alfalfa

## Fixed evidence setup
seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`; horizon `365` (`730` for stand-age/year-boundary); `realism_v1` for zone/weather.

## Runtime status
**Not re-probed.** No probe/tests/lint/typecheck/lat CLI/providers.

## Queries / reads used
- `src/farmbench/catalog/data/crops/alfalfa.json` (all).
- `grep alfalfa` across `src/farmbench`.
- Read `engine/forage.ts` (40–219).
- Read `engine/crop-completion.ts` (1040–1069).
- Read `engine/crop-completion-harvest.ts` (540–564, 1372–1401).
- Read `engine/crop-quality.ts` (570–620, 640–675, 1938–1957).
- `grep perennialStandValueCents` → `crop-valuation.ts:75`, `realism/zone-nav.ts:60`.
- Read `engine/intercropping.ts` (1–259).

## Verified
- Establishment factor call at planting.
- Rain-damage derivation, maturity feed factor and harvest stamping.
- Stand-age floor; forage quality grade bands.
- Forage moisture bands from catalog; combustion bound.
- Rotation interval and legume credit; contract-discounted membership.

## Could not verify
- Full dispatcher success (no probe).
- Stand value in scored NAV (A-01).
- Per-outlet parity (A-02).

## Evidence-class summary
source-verified: majority. committed-artifact: catalog/lat.md. runtime-probed: none. historical: none relied on.

## Enhancement pass

Re-read: the prompt (`prompts/consequences/crops/14-alfalfa.md`), `lat.md/crops.md`, all ten gate
documents, the causal-chain matrix and the cited source symbols.

Re-verified (source-verified):
- A-01 is **invalidated**: `perennialStandValueCents` (`crop-valuation.ts:75`) is called at
  `scoring.ts:1208` inside `cropAssetValues`, which is the default `cropValues` pricer
  (`scoring.ts:178`) consumed at `scoring.ts:603`; the zoned realism helper
  (`realism/zone-nav.ts:60`) is an additional caller. Alfalfa's stand gets `valuation.kind:
  'perennial'` at `crop-completion.ts:1151-1166` (`perennial = crop.gdd.basis === 'per_cut' &&
  !isFlower`, `:1093`) with `standLifeYears: 4`, and `alfalfaStandAgeFactor` feeds
  `managementQuality` -> `cumulativeQuality` (`agronomy.ts:2028-2046`, `phenology.ts:747`), so
  age decline reaches NAV.
- A-02: every settlement call site uses `settledLotPriceCents` with `lotQualityPricingInputs`
  (`markets.ts:794-815`, `markets-tool-sell-spot.ts:607-638`, `markets-specialty.ts:1272-1304`,
  `market-channels.ts:1100-1106`, `logistics.ts:1709-1742`, `flower-enterprise.ts:352-357`,
  `lease-engine.ts:157-163`, `animal-enterprises.ts:1632`). Per-outlet regression tests remain
  the open part.
- Catalog price: `alfalfa.json:45-49` is 15,000¢/t, the value the stand valuation reads through
  `crop.base_price.amount_cents` (`crop-completion.ts:1101`) - no drift.

Could not re-verify:
- Runtime behaviour: **not re-probed** (seed 1 / standard / 365-730 days). Bale rollover and
  per-outlet dispatcher economics stay unproven.

Queries used: grep `perennialStandValueCents`, `alfalfaStandAgeFactor|alfalfaEstablishmentFactor|
alfalfaForageQuality`, `CONTRACT_DISCOUNTED_CROPS`, `settledLotPriceCents(`,
`lotQualityPricingInputs`, `kind: 'perennial'|valuation:`; reads of `scoring.ts` (560-640,
1170-1229), `crop-valuation.ts` (60-104), `crop-completion.ts` (1020-1179), `crop-quality.ts`
(620-690, 1640-1712, 1925-1957), `timing-curves.ts` (1041-1070), `forage.ts` (120-199),
`catalog/data/crops/alfalfa.json`.

Evidence-class summary: source-verified for A-01 and A-02; committed-artifact for catalog rows;
runtime-probed: 0; historical: 0 (all original claims were source-verified, one was stale).
