# Findings and fixes - 64 flower holiday demand

Severity counts: **High 0 / Medium 2 / Low 2**. Source-verified from the current tree; no
dispatcher probe was run (`--seed 1` intended, not executed), so no runtime ledger delta is
claimed.

Defect classes ranked separately: mint defect, inert gate, dead/missing driver,
notice-only gate, silent default, caller-supplied authority.

---

## F64-01 - Medium - Notice-level mechanic: the "holiday pulse" is the generic pre-harvest curve

`DEFAULT_PRICE_PROFILES.cut_flowers` sets `preHarvestPeakDay: 45` and
`sunflower_flowers` 130 (`src/farmbench/engine/markets.ts:438-454`), but
`seasonalMarketFactor` (`markets.ts:547-571`) applies the same Gaussian lift to every crop:
at most `PRE_HARVEST_PREMIUM` = 4% (`:485`) with a 45-day width, minus a 10% harvest discount.
There is no holiday calendar, no flower-specific demand term and no holiday-keyed event
(`price_spike` is random: `events.ts:496`, `events-breadth.ts:28`). Against ~1.3% daily
volatility the pulse is weak, and the profile comment's "gift-holiday demand pulse" is a
label rather than a mechanic.

Live-caller chain: `createMarketSystem` (`market-system.ts:471-477`) -> `stepMarketPrices`
(`markets.ts:574-648`) -> `seasonalMarketFactor` -> `marketPrice`
(`markets.ts:651-653`) -> `sell_direct` pricing (`market-channels.ts:1189-1192`).

Fix: add a holiday demand term keyed by crop and calendar day (a published multiplier or a
holiday event) with a calibrated magnitude, and keep the generic pre-harvest curve for
ordinary seasonality.

---

## F64-02 - Medium - Provenance gap: peak days are code literals with a low-confidence fallback

Only `basePriceCents` can arrive from the catalog. `preHarvestPeakDay`/`harvestPeakDay` live
in `DEFAULT_PRICE_PROFILES` (`markets.ts:343-455`), and a quote without catalog provenance
is labelled `MARKET_BASE_PRICE_FALLBACK_PROVENANCE`
(`code-literal:markets.ts#BASE_PRICES_CENTS`, confidence low, `markets.ts:473-480`,
applied at :519-523). The holiday timing therefore has no published provenance even though
the flower base price does (`catalog/data/crops/cut_flowers.json:44-49`, estimate/low).

Fix: publish peak days (or a holiday calendar) in the crop catalog and carry their
provenance into `priceProvenance`.

---

## F64-03 - Low - Navigation gap: the bid read refuses flower crops

`manage_markets action=bid crop=cut_flowers` returns `NON_BUSHEL_LOT` through
`bushelOnlyCropBlock` (`src/farmbench/tools/registry/market-rhythm.ts:87-106`) even though
the market carries a per-bunch close and the lot read path accepts bunches
(`market-rhythm.ts:106-140` uses `bushelOnlyLotBlock` on the lot too). An agent following
the "read a cash bid" route for flowers hits a dead end and must know to use
`get_market_prices`.

Fix: allow bunch crops in the bid read (quote per bunch), or return the per-bunch close
with a named `unit` instead of `NON_BUSHEL_LOT`.

---

## F64-04 - Low - Silent default: an unprofiled crop gets a generic grain-shaped season

`createMarketState` (`markets.ts:490-530`) invents `{preHarvestPeakDay: 150,
harvestPeakDay: 225}` with no unit for any crop that has a catalog base price but no
published profile (:504-510). A mistyped or newly added flower id would silently get a
grain calendar and a bushel default instead of a hard rejection - the silent fallback the
brief flags as the primary mint risk in this lens.

Fix: fail closed for ornamental crop ids without a published profile, or derive their
profile from the flower contract.

---

## What already works (not findings)

- Flower price profiles exist with the bunch unit and are present in `BASE_PRICES_CENTS`
  by construction (`markets.ts:438-470`).
- The seeded evening path is deterministic and mean-reverting (`markets.ts:574-648`).
- The market system steps on the same clock the sale reads (`market-system.ts:436-477`).
- Daily capacity is enforced on the live direct sale and the demand settlement
  (`direct-channels.ts:114-124`; `market-channels.ts:930-951`;
  `flower-enterprise.ts:460-494`).
- Unsold bunches decay and write down, and processed goods spoil with a matching ledger
  write-down (`crop-quality.ts:1218-1320`; `value-added-processing.ts:1029-1110`).
- Caller price/grade marks are echoed as ignored and never priced
  (`markets.ts:221-236`; `market-channels.ts:919-928`;
  `market-sale-paths.ts:474-710`).
