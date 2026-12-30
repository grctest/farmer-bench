# Stage 2 — Purchase and lot

## Claimed reality

The purchase posts one cash expense and creates a uniquely identified feed lot
with the documented quantity.

## Trace — path A: farm-mixed TMR (`mix_tmr`, the documented path)

| Link | Where | Evidence class |
|---|---|---|
| Public tool | `mix_tmr` — `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (order 51.1, phase `M/A/E`) | source-verified |
| Schema → handler | closed schema (`additionalProperties: false`) at `inputs.ts:606-648` → `invoke` at `inputs.ts:649` | source-verified |
| Availability | `LIVESTOCK_ONLY_TOOLS` (`registry.ts:1086`), gated on `hasDomain(state, 'livestock')` | source-verified |
| Component validation | needs hay, silage, grain, mineral-mix lot ids + kg; product ids checked against `TMR_*_SPEC` (`inputs.ts:651-696`); grain share 40–85% (`inputs.ts:706-714`); per-component share bounds (`inputs.ts:716-734`) | source-verified |
| Equipment gate | delivered, serviceable, calibrated `tmr_mixer` machine; refusals name `buy_machine` / `repair_machine` / `schedule_maintenance` / `get_machinery_status` (`inputs.ts:756-817`) | source-verified |
| Weather/pad gates | `FEED_FROZEN`, `FEED_SOAKED`, `PAD_UNTRAFFICABLE` unless `trafficOverride` (`inputs.ts:893-931`) | source-verified |
| Mutation | consumes each component lot's kg and pro-rata value (`inputs.ts:1058-1081`); mints `TMR-<year>-<day>-<ledgerPostings+1>` lot with `quantity = round(totalKg)`, `valueCents = sum(component value)`, `components: [...]`, `tmrMix: {...}` (`inputs.ts:1093-1116`) | source-verified |
| Ledger effect | `postLedgerEntry` fuel (`fuelConsumptionPosting`) + wear (`repairs`/`cash`); cash mirror updated from `accountBalanceCents` (`inputs.ts:1008-1039`, `:1148-1160`) | source-verified |
| Herd stamp | `fedTMRUntilDay/Year` = clock.day + 7 for the bound/first dairy herd (`inputs.ts:1123-1146`) — see TMR-05 | source-verified |
| Uniqueness / invariant | duplicate lot ids fail `assertUniqueIds` (`state/invariants.ts:1462`, `:1514`, `:1686`) | source-verified |
| Observation | `tmrMixing.lots[]` via `buildObservation` (`observe.ts:5527-5552`, `:6049`) | source-verified |

## Trace — path B: catalog purchase (`order_input`)

| Link | Where | Evidence class |
|---|---|---|
| Public tool | `order_input` — `inputs.ts:157`; schema `inputActionSchema('order_input')` at `inputs.ts:164` | source-verified |
| Supplier resolution | `supplierId = arg || product.supplier_id`; `tmr-ration` has `supplier_id: null` → `UNKNOWN_ID` unless the caller names a supplier (`inputs.ts:179-188`) | source-verified |
| Order placement | `placeInputOrder` (`input-market.ts:595`): validates category, prices from catalog, schedules an `input_delivery` with lot id `L-<orderId>` and prepaid ledger (`input-market.ts:905-931`) | source-verified |
| Delivery | `deliverDueInputOrders` on morning tick (`input-market.ts:1049`): posts `inventory`/`prepaid_expenses` and appends the lot (`input-market.ts:1084-1107`) | source-verified |
| Lot shape | delivered lot has no `components` or `tmrMix` seam (only `id/productId/quantity/unit/valueCents`) → a label-only TMR | source-verified |

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Purchase available with cash + feed suppliers | partially — 200 kg at 45c/kg = 9,000c; `order_input` requires an explicit feed supplier because the row has `supplier_id: null` | `feed.json:101-116`, `inputs.ts:179-188` | source-verified |
| Mix path available with a `tmr_mixer` | yes — reachable from the opening farm (`buy_machine`, lead time) | `inputs.ts:756-817`, `lat.md/livestock.md:103` | source-verified |
| One ledger posting per mix | yes — fuel and wear legs in one balanced `postLedgerEntry` (fuel leg always present; wear leg when > 0) | `inputs.ts:1008-1039`, `ledger.ts:150-258` | source-verified |
| Unique lot id | yes — `TMR-<year>-<day>-<postings+1>`, duplicate-id invariant | `inputs.ts:1093`, `invariants.ts:1462`, `:1514` | source-verified |
| Documented quantity | yes — `quantity = round(sum componentKg)` (must be integer kg on component inputs) | `inputs.ts:1093-1112` | source-verified |
| Value conserved (NAV) | yes — component values are subtracted exactly as the new lot value is summed (same rounding expression) | `inputs.ts:668-680`, `:1058-1081` | source-verified |
| Consumption is at-most-once | yes — feeding debits the lot (`registry-livestock.ts:870-927`); lot filtered when quantity reaches 0 | source-verified |
| Lot survives tick / year boundary | yes — inventory is not reset by the clock; `fedTMRUntil*` wraps at year boundary (`inputs.ts:1137-1145`) | source-verified |

## Ledger effect detail

- Mix: debit `fuel` / credit `cash` (state-derived burn × diesel quote) and
  debit `repairs` / credit `cash` (wear cents). No feed expense is posted at
  mix time; the feed expense posts when the herd's reserve is consumed
  (`src/farmbench/engine/livestock-tick.ts:688-705`).
- Purchase: debit `prepaid_expenses` / credit `cash`; delivery debit
  `inventory` / credit `prepaid_expenses`.
- NAV: inventory `valueCents` is summed in `collectRawSums`
  (`src/farmbench/engine/scoring.ts:852-858`) and haircut in
  `assembleNav` — the lot is in the `inventory` NAV bucket.

## Verdict

**Partially functional.** The documented production path (`mix_tmr`) posts
state-derived costs, mints a uniquely identified lot, conserves value and
consumes components once. The catalog "bought TMR" path is only reachable with
a caller-supplied supplier and yields a lot with no composition seam
(TMR-03).

## Next enabling tool

`buy_machine` (tmr_mixer) → `order_input` (four feed lots) → `mix_tmr` →
`manage_livestock action=feed`.

