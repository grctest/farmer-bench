# Stage 1: Position authority

Verdict: **Pass (fully functional)** · Evidence class: **source-verified**

## Complete seam trace

| Item | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tool | `buy_futures` (order 63, phase `M/A/E`), provider-visible | `src/farmbench/tools/registry/markets.ts:1138-1293` | source-verified |
| Handler | Reads crop from caller, rejects non-bushel crops, derives quote from engine market state; quantity/side/deliveryDay are agent choices bounded by validation, **never a caller price** | `markets.ts#buy_futures`:1147-1243 | source-verified |
| Mutation | Appends `FuturesPosition` with `entryPriceCents` from `futuresQuoteCents(...)`; posts balanced margin debit + cash credit and a once-keyed exchange fee | `markets.ts:1174-1181`, `:1202-1206`, `:1230-1280`; `markets.ts#futuresQuoteCents` | source-verified |
| Night caller | n/a (opening is interactive; no Night caller needed) | — | source-verified |
| Observation | `get_futures_curve`/book rows recompute the mark from state at `:685-707` of `tools/registry/quotes.ts`; position book in `observe-views.ts:1368-1424` | `quotes.ts:680-718`, `observe-views.ts:1368-1424` | source-verified |
| Ledger effect | `margin` debit / `cash` credit at open; exchange fee against `marketing`+`cash` with stable `futures-exchange-fee:<id>:open` key | `markets.ts:1244-1267`; `markets.ts#postExchangeFee` | source-verified |
| Position shape | `FuturesPosition` carries engine mark/margin/call fields; contract quantity and price are stored, not caller-supplied at settlement | `src/farmbench/engine/markets.ts#FuturesPosition:104-125` | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `buy_futures` registered with complete schema; `get_futures_curve` / position book read-only tools exposed (`quotes.ts:680-718`) |
| Reachable | Pass | An agent with cash can open a hedge in any interactive phase (`markets.ts:1144`, cash check `:1208-1217`) |
| Executed | Pass | Position appended and margin/fee posted atomically (`markets.ts:1269-1290`) |
| Effective | Pass | `entryPriceCents = futuresQuoteCents(market, crop, …)`; caller price keys are not read; non-bushel crop refused (`markets.ts:1151-1181`) |
| Observable | Pass | Mark/floor/quantity stored and published (`quotes.ts:685-707`, `observe-views.ts:1378-1424`) |
| Settled | Pass | Balanced open posting; once-keyed exchange fee (`markets.ts:1244-1267`) |
| Repeatable | Pass | Unique id from year/day/sequence; no caller identity injection (`markets.ts:1230`) |

## Trace and notes

- Contract, quantity and entry price come from engine market state/catalog, not a caller price: the crop is bound to the market crop (`corn_early → corn`, `:1155`), the quote is `futuresQuoteCents` from `state.market` (`:1174-1181`), and quantity/side/deliveryDay are bounded agent choices (`:1189-1229`).
- The same term-structure authority (`futuresMarkPriceCents`) is used for entry, Night mark and close/expiry settlement, so a same-instant round trip is flat and no price is forged.
- Scope guardrail: option short margin is a separate instrument and is not audited here except that it shares the engine mark authority; no finding.

Findings: none.
