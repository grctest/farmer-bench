# Stage 8 — Sale and outlet gates

## Scope

Verify `sellPerennialFruitLot` prices from `round(lot.valueCents / lot.quantity)`
with no external quote, honours `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`, and
that every other outlet accepts or refuses a fruit lot with the same grade and
lien gates. A caller-supplied price or a bypass sale would be a money-mint
finding.

## Evidence matrix

| Check | Result | Evidence class | Source symbol |
|---|---|---|---|
| Price is book value ÷ quantity, rounded | pass | source-verified | `sellPerennialFruitLot` (1124-1254) line 1185 `Math.round(lot.valueCents / lot.quantity)` |
| No external quote is consulted | pass | source-verified | 1191-1197 (`revenueCents = lot.valueCents`; comment says spot quote cannot exist for fruit ids) |
| Caller price ignored | pass | source-verified | tool schema `sell_perennial_fruit` accepts no price key (`CALLER_ATTESTATION_ARG_KEYS` echo only; handler reads only `lotId`/`lot_id`) |
| Lien gate shared | pass | source-verified | line 1181 `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` → `SALE_REQUIRES_LIEN_RELEASE` |
| `sample` grade refused | pass | source-verified | 1177-1180 (`FRUIT_REFUSED_GRADES`) → `QUALITY_REFUSED` |
| Relabelled cooled lot refused | pass | source-verified | `isFruitInstantSaleBasis` 1169-1176 → `INSTANT_SALE_ONLY` |
| Bunch/flower lot refused | pass | source-verified | `bushelOnlyLotBlock` guard 1151-1157 → `FRUIT_FLOWER_LOT_CODE` |
| Missing/zero-quantity lot refused | pass | source-verified | 1158-1164 `NO_SUCH_LOT` |
| Other outlets share the refusal (`sample` → paid disposal) | pass | source-verified | `market-channels.ts:236-262` (forced sale), `value-added-processing.ts:50-70` (processing), `community.ts:227-260` (donation) all call `disposePerennialFruitLot` |
| Refused lots can never be donated for standing | pass | source-verified | `community.ts:227-262` disposal path; `disposePerennialFruitLot` posts `losses` debit / `cash` credit |
| Spot/direct outlets cannot price a `grape` lot | pass | source-verified | `marketPriceUnit('grape')` yields a non-`lb` unit → `marketPriceForLot` 0 (`markets.ts:670-677`); `grape` not in `CROP_IDS` → no quote |
| Sale tool declares required `lotId` | **gap** | source-verified | `sell_perennial_fruit` has no `inputSchema`; no `REQUIRED_TOOL_ARGS` entry (`tools/registry.ts:603-612`) — F-1 |
| Sale tool in lat.md tool list | **gap** | source-verified | `lat.md/crops.md:146` omits `sell_perennial_fruit` — F-3 |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool/action + schema | `sell_perennial_fruit` (`tools/registry/perennial-blocks.ts:451-468`): phase `M/A/E`, `domain: field_work`; **no hand-written `inputSchema`** → generated fallback schema (`fallbackArgKeysFor` → `COMMON_TOOL_ARG_KEYS` includes `lotId`/`lot_id`). |
| Registration | order 150.55; no alias entry; no required-arg alternative. |
| Availability predicate | phase `M/A/E`; no state predicate. |
| Handler | reads `lotId`/`lot_id`, calls `sellPerennialFruitLot`, returns `OK`/code. |
| Engine mutation | `sellPerennialFruitLot` posts `cash` debit / `crop_sales` credit, consumes the lot via `consumeInventoryQuantity`, updates `finance.cashCents`. |
| Scheduler / Night | None. |
| Persisted state + invariants | Inventory lot removed, ledger lines added; `inventory`/`ledger` invariants. |
| Observation / alert | `get_inventory` exposes the lot; `harvestBlock` data includes `saleRedirect: ['sell_perennial_fruit']`. |
| Ledger / NAV settlement | One cash/crop_sales posting equal to `valueCents`; no lot remains after full settlement. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#disposePerennialFruitLot`, `#isFruitInstantSaleBasis`; `src/farmbench/engine/lender.ts#lienSaleGuard`. |
| Evidence class | source-verified |

## Outlet parity note

`grape` fruit lots are catalog-independent (`productId: 'grape'`, `unit: 'lb'`,
`valueCents`). The only outlet that can settle them is `sell_perennial_fruit`;
spot/elevator/direct paths price via `spotQuoteForLot` / `marketPriceForLot`,
which yield zero for a non-catalog product (`markets.ts:670-677`, `:860-880`),
so no alternative outlet can mint a different price. The grade refusal and
paid-disposal path are shared by forced-sale, processing and donation outlets.

## Verdict

**Partially functional (in-year)** — the sale outlet is fully wired and
caller-proof for the mid/high grades, but a `grape` block cannot reach it inside a
365-day run (stage 5), and its missing declared schema / required-arg entry plus
its omission from the lat.md tool list are logged (F-1, F-3).
