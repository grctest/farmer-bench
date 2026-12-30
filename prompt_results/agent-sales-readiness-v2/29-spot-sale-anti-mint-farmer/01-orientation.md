# 01 — Orientation

**Stage question:** do `buildObservation` and the market reads surface lot IDs,
grade and the live buyer bid before any sale?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-orientation.ts`, `run/probe-anti-mint-loop.ts`, `--seed 1`)

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts:5509`) publishes a
  `sales` block from `buildSalesObservationSlices`
  (`src/farmbench/engine/observe-views.ts:1574`). On a seed-1 run the block is
  present with `saleableLots`, `gradeDiscountLadder`, `assetSales` and
  `elevator` (`OBS_DAY1`).
- Each saleable-lot row carries the identifiers and the engine quote an agent
  needs: `lotId`, `cropId`, `quantity`, `unit`, `grade`,
  `basePriceCentsPerUnit`, `gradeDiscountRate`, `buyerStandingMultiplier`,
  `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit`, `spotQuoteSource`,
  `moisturePct`, `mycotoxinRiskIndex`, quote age (`quoteYearIndex`, `quoteDay`,
  `quoteAgeDays`) and `enablingTool: "sell_spot"`.
- With the lot actually readable (`CORN_ONLY` probe): a 10,000 bu corn lot at
  15.5% moisture and `US No. 1` surfaced
  `spotQuoteCentsPerUnit: 460`, `spotQuoteSource: "lot-value"`,
  `buyerStandingMultiplier: 1`, `moisturePct: 15.5`, `grade: "US No. 1"`,
  `enablingTool: "sell_spot"`. The buyer bid is therefore observable before a
  sale.
- `get_standing` reports the elevator counterparty score (50 / `neutral` on a
  fresh run), and `get_reputation {counterpartyId: "elevator"}` returns the same
  record, so the standing multiplier can be cross-checked.

## What is broken

### O-1 — the sales slice collapses `saleableLots` to one row (High)

`buildSalesObservationSlices` adds the raw inventory (`lot.quantity > 0`) sorted
by id and capped at `SALES_SLICE_LIMIT = 4`
(`src/farmbench/engine/observe-views-slices.ts:109`), then
`boundSalesSlices` (`src/farmbench/engine/observe-views-slices.ts:163`) prunes
floor slices until the JSON fits `SALES_SLICE_CHAR_BUDGET = 900`
(`:115`). `elevator` is in `SALES_SLICE_FLOOR` (`:145`) and is ~4,000+ chars on
its own, so the floor alone always exceeds the budget and the loop pops
`saleableLots` down to a single row.

Seed-1 evidence:

- Fresh inventory is `L-001` diesel, `L-002` layer-ration, `L-003`
  straw-bedding, `L-004` spare-parts (`get_inventory`).
- `get_observation` on seed 1 returns `sales.saleableLots` = `[L-001]` (`1`
  row), even though all four lots are saleable/listed (`probe-obs.ts`,
  `salesChars 5033`, `slChars 936`).
- Add a corn lot (`L-CORN-TWO`): `saleableCount: 1`, `lotIds: ["L-001"]`,
  `cornVisible: false` (`TWO_LOTS`). The harvested lot an agent most needs to
  sell is invisible in `get_observation`.
- Only when the corn lot is the sole inventory (`CORN_ONLY`) does it appear.

Fix: prune the `elevator` slice (or cap its slot rows) before popping
`saleableLots`; or raise/split the budget so the elevator floor cannot consume
it; and prefer lots with a non-zero `spotQuoteCentsPerUnit` over
diesel/ration/spare-parts rows so the visible row is a grain lot.

### O-2 — `sales.buyerStanding` is null before the first sale (Low)

`buildSalesObservationSlices` builds `slices.buyerStanding` only from
`Object.entries(state.reputation?.counterparties ?? {})`
(`observe-views.ts:2587`), which is empty on a fresh run (`OBS_DAY1`
`buyerStanding: null`). The top-level `reputation` array and `get_standing`
still show `elevator: 50 / neutral`, and the lot quote carries
`buyerStandingMultiplier: 1`, so the bid is not wrong — only the standing
decision slice is absent until a sale writes a counterparty record.
`get_market_standing` returns `{defaults:0, blacklistedBuyers:[],
counterpartyStanding:{}, directSales:{}}` with no elevator score at all.

Fix: seed `slices.buyerStanding` from the same reputation authority as
`get_standing`, or add the elevator standing to `get_market_standing`.

## Bottom line

Orientation works only partially: lot grade, moisture and the engine quote are
surfaced correctly *when the lot is one of the visible rows*, but the
observation's char budget makes a newly harvested lot invisible behind the
seeded non-grain lots. An agent must read `get_inventory` to discover lot IDs
and cannot trust `sales.saleableLots` as a complete sale list. See
[findings-and-fixes.md](findings-and-fixes.md) F-02 and F-05.

