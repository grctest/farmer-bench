# Stage 5 — Sale gate and price authority

**Verdict: Pass** (Low helper/authority drift PH-A5). All rows `[source-verified]` unless marked `[committed-artifact]`.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Exposed — `sell_direct` / `sell_product` accept `processed_*` | Pass | `markets.ts:927-961` finished-good branch; `market-channels.ts:515,876-894`; schema admits `product/lotId/quantity` | source-verified |
| Effective — engine price for `processed_*` | Pass | `#finishedGoodPriceCentsPerKg` `value-added-processing.ts:206-214`; register used at `markets.ts:169`, `market-channels.ts:515` | source-verified |
| Effective — engine price for `-GRADED` lots | Pass (with PH-A5) | `settledLotPriceCents` over `lot.valueCents` + market quote `market-sale-paths.ts:476-708`, invoked `market-channels.ts:1204-1244` | source-verified |
| Caller prices ignored at every outlet | Pass | `ignoredArgs` from `FINISHED_GOOD_PRICE_ARGS`/`IGNORED_SALE_PRICE_ARGS`/`grade` `market-channels.ts:922-932`, `markets.ts:942-947`; price filters `input-schema-fallbacks.ts:752,1402-1416` | source-verified |
| Gate parity — graded lots gated at every outlet | Pass | direct `:854`; product `:186,212,1019`; spot `engine/markets.ts:994`; Night fill `market-system.ts:1539`; elevator/logistics `logistics.ts:1536`; community `community.ts:415`; processing intake `value-added-processing.ts:903-908` | source-verified |
| Finished-good gate at every outlet | Pass | `#finishedGoodSaleGate` `value-added-processing.ts:625-666`; used at `markets.ts:185,239`, `market-channels.ts:877`, `community.ts:429`, `markets-specialty.ts:963`, `market-system.ts:1612` | source-verified |
| Blocked sale names the disposal/recovery tool | Pass | `gradedLotSettlementBlock` `value-added-processing.ts:527-545` → `dispose_expired_finished_good` / `get_food_safety_status`; direct `:864-866` | source-verified |
| Design intent | Pass | `lat.md/crop-operations.md#Value-added processing` (`:121`), `lat.md/community-welfare.md` (`:27`) | committed-artifact |

## Complete trace

- **Public tool / action & exact schema:** `sell_direct` (domain `markets`, phase `M/A/E`; keys include `action, lotId, lot_id, crop, product, quantity, qty, channel` from `COMMON_TOOL_ARG_KEYS`), `sell_product` (order 52, domain `markets`, phase `M/A/E`, `markets.ts:912-918`; keys `action, product, productId, crop_id, quantity, qty, lot_id`); `COMMON_TOOL_ARG_KEYS:1199` supplies camelCase aliases such as `lotId`.
- **Registration & availability predicate:** `sell_product` is additionally exposed on a farm with processed inventory / value-added lines or batches via `hasValueAddedInventory` (`registry.ts:1058-1061,1077`); `sell_direct` is a normal markets-domain tool.
- **Handler:** `sell_direct` resolves the lot and channel, gates graded lots (`:851-870`) and finished goods (`:876-894`), computes a state-derived price (`:1192-1244`), settles via `sellSpotLot` (`:1259`), echoes ignored price/grade keys (`:922-932,1370`). `sell_product` takes the finished-good branch when `finishedGoodPriceCentsPerKg(product) !== undefined` (`:927-961`), otherwise redirects crop lots to `sell_spot`/`sell_direct` (`:975-985`) and still gates any graded lot it encounters (`:1018-1030`).
- **Engine mutation:** `settledLotPriceCents` (`:476-708`) returns a state-derived per-unit price capped by the market quote; `sellSpotLot` (`engine/markets.ts:994`) rejects blocked graded lots before consuming inventory/cash; `sellFinishedGoodLot` (`markets.ts:169-262`) uses the register price and applies lien/gates.
- **Scheduler/Night caller:** Night fills re-check the graded gate before settlement (`market-system.ts:1539`) so a fill cannot turn a blocked lot into a harness throw inside `sellSpotLot`.
- **Persisted state & invariants:** gates read only persisted `gradedAt*`/`gradedSpoiled`/batch/spoilage/withdrawal/lien fields; no caller field can clear them; `assertSaleAmounts` and ledger once-keys keep settlement single-post.
- **Observation / alert:** blocked sales return `code` plus `reason` and `enablingTool` (`dispose_expired_finished_good` / `get_food_safety_status` / `process_harvest_lot`); `get_postharvest_status` and observation `gradedLots` publish age/shelf-life/spoiled with `enablingTool: 'sell_direct'`.
- **Ledger / NAV settlement:** direct and product paths post one cash/crop-sales entry via the shared settlement; caller price marks are echoed as `ignoredArgs`, never posted.
- **Exact source symbol:** `value-added-processing.ts#gradedLotSaleGate`, `#gradedLotSettlementBlock`, `#gradedLotPriceCentsPerKg`, `#finishedGoodPriceCentsPerKg`, `#finishedGoodSaleGate`; `market-sale-paths.ts#settledLotPriceCents`; `market-channels.ts`/`markets.ts` sale handlers; `engine/markets.ts#sellSpotLot`.
- **Evidence class:** source-verified (design intent committed-artifact).

**PH-A5 (Low):** `gradedLotPriceCentsPerKg` divides `valueCents` by *native* quantity (so it is cents per bushel/pound/bunch, not "/kg") and is only echoed as `gradedRegisterPriceCentsPerKg` (`market-channels.ts:1347-1349`); the real price authority is `settledLotPriceCents(lot.valueCents, quote)`. Caller-proof pricing still holds. Fix/scenarios in [findings-and-fixes.md](findings-and-fixes.md#ph-a5-low--gradedlotpricecentsperkg-is-not-the-sale-price-authority-and-its-unit-label-is-misleading).

**PH-01 resolved since prior audit:** contrary to the prompt's post-remediation caveat, current source enforces the graded gate at spot/elevator/logistics via `gradedLotSettlementBlock` — see [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit-do-not-re-report-as-open).
