# 04 — Buyer quote and `sell_spot`

## What the persona needs

The engine must derive the spot quote from persisted state and grade, and any caller-supplied price or buyer must not be able to move the paid price.

## Docs intent

- [[events-markets#Markets and prices]]: `sell_spot` settles the explicitly graded lot by id through `sellSpotLot`; a caller price is ignored unless it is engine-derived.
- [[events-markets#Markets and prices]]: spot is the bushel-denominated elevator outlet; `sell_spot` is exposed in the markets domain.

## Source trace

- Tool: `sellSpotToolEntries` in [markets-tool-sell-spot.ts](/workspace/farmer-bench/src/farmbench/tools/registry/markets-tool-sell-spot.ts) (phase `E`, name `sell_spot`), reachable through the dispatcher.
- Price path: `marketPrice` → `settledLotPriceCents` ([markets-tool-sell-spot.ts:632](/workspace/farmer-bench/src/farmbench/tools/registry/markets-tool-sell-spot.ts:632)) → `sellSpotLot` with `priceIsStateDerived=true`.
- `IGNORED_SALE_PRICE_ARGS` rejects caller pricing; `CALLER_SPOT_OVERRIDE_ARGS` (`destination`, `dest`, `venue`, `buyer`, `deliveryDay`, `deliveryYearIndex`) are echoed in `ignoredArgs`.
- The separate read-only preview `getElevatorMatrix` in [logistics.ts:849](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:849) builds its quote from `marketPrice` + `destinationRealizedPriceCents` and never calls `settledLotPriceCents`/`spotQuoteForLot`.

## Fixed-seed runtime evidence (`--seed 1`)

Probe `bun /tmp/grade-probe.ts quote` (all calls at the evening phase, 1,000 bu corn):

| Lot grade | Quote / effective price | Revenue | Cash delta (after friction) |
|---|---:|---:|---:|
| US No. 1 | 460c | 460,000 | 458,850 |
| US No. 2 | 451c | 451,000 | 449,872 |
| sample | 391c | 391,000 | 390,022 |
| high moisture | 405c | 376,331 (966.25 paid bu, 15,000c drying) | 375,382 |

- Caller price `{"priceCentsPerUnit": 99_999, "marketPriceCentsPerUnit": 99_999}` → `VALIDATION_ERROR` (schema rejects additional properties). No cash movement.
- Caller buyer override `{"buyer":"someone","destination":"someone","deliveryDay":1}` → `OK` but the quote stayed at the engine 451c and the three fields were echoed in `ignoredArgs`.
- `manage_markets {"action":"bid","lotId":...}` returned the authoritative US No. 2 quote 451c, `bidCents 459`, `spreadCentsPerUnit 8`, `enablingTool: "sell_spot"`.

### Buyer comparison defect

Probe `bun /tmp/grade-probe.ts matrix-settle` on a US No. 2 corn lot (1,000 bu):

- `get_elevator_matrix` advertised `marketQuoteCentsPerBu: 460`, `realizedPriceCentsPerBu: 469`, `settlementCents: 469000`, `ticketLines: [{label:"gross", amountCents:469000}]`.
- `settle_elevator` for the same lot and the matrix's own `dest:"coop_contract"` settled `rawQuoteCentsPerBu: 469`, `grade: "US No. 2"`, `gradeDiscountCents: 9380`, `priceCentsPerUnit: 460`, `settlementCents: 460000`, ticket lines `gross 469380`, `grade_discount -9380`.
- Variance: **+9,000c overstatement** by the matrix; it omitted the entire 2% grade haircut.

## What works

- `sell_spot` is exposed, phase-gated and dispatcher-reachable.
- The engine quote is authoritative; caller-supplied prices are rejected or ignored; grade flows into `effectivePriceCentsPerUnit` and cash.
- `manage_markets action:'bid'` anchors to `spotQuoteForLot` and gives the agent a settleable quote.

## What is broken or missing for an agent

1. **`get_elevator_matrix` ignores lot grade (High).** It is the main pre-sale buyer comparison tool, but it advertises the gross quote and a settlement with no grade discount (probe: 469,000 vs 460,000). An agent routing by the matrix will be surprised by the lower settlement.
2. **The matrix also ignores lot value cap, storage docks and buyer reputation.** `destinationRealizedPriceCents` only adds premium and basis to the market quote.
3. **The matrix ranks destinations by net revenue that is not grade-adjusted**, so the chosen destination can change once rank is applied.
4. **Buyer override arguments are accepted and ignored rather than rejected.** This is safe for price integrity but can mislead an agent that thinks `buyer`/`destination` is honoured.

## Fixes

- In [logistics.ts:849](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:849), call `spotQuoteForLot` / `settledLotPriceCents` for the lot and use `gradeAdjustedMarketPriceCents` as the base before applying destination premium/basis; rank with the graded quote.
- Make `get_elevator_matrix` publish the same `buildSettlementTicket` lines the live settlement will produce (including `grade_discount` and any value-cap effect).

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **`sell_spot` is working and safe; the pre-sale buyer matrix overstates graded settlements.**

