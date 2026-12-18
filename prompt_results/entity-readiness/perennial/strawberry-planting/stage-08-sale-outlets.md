# Stage 8 — Sale and outlet gates

**Result: partially functional** (PS-03 Medium, PS-04 Low). Evidence: **source-verified** (no runtime probe). Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon (declared only).

## Complete trace

- **Public tool / action / schema.** `sell_perennial_fruit`, order 150.55, domain `field_work`, phase `M/A/E` (`tools/registry/perennial-blocks.ts:423–440`). **No hand-written `inputSchema`** and **no `REQUIRED_TOOL_ARGS` entry** → generated schema from `fallbackArgKeysFor` (input-schema-fallbacks.ts:1401–1420) which includes `lotId`/`lot_id` via `COMMON_TOOL_ARG_KEYS` (1215–1217) but requires nothing (PS-04).
- **Registration / availability.** Single entry; no owner-hour gate; no `available`/`prerequisite` predicate.
- **Handler → engine.** `sellPerennialFruitLot` (`engine/perennial-blocks.ts:1125–1248`). Gates in order: `bushelOnlyLotBlock` → `FLOWER_BUNCH_ONLY` (1161–1163); missing/unknown/empty lot → `NO_SUCH_LOT` (1164–1170); `isFruitInstantSaleBasis` → `INSTANT_SALE_ONLY` (1171–1175); `FRUIT_REFUSED_GRADES.includes('sample')` → `QUALITY_REFUSED` (1176–1181); `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` → `SALE_REQUIRES_LIEN_RELEASE` (1182–1185); price derived as `round(lot.valueCents / lot.quantity)` with a safe-integer/positive check → `INVALID_SALE` (1186–1189).
- **Caller-proof economics.** Revenue is `lot.valueCents` (1194–1197), posted once as `cash` debit / `crop_sales` credit (1198–1210); inventory is consumed by `consumeInventoryQuantity` (1216–1220). Fruit ids are outside the spot market catalog, so no external quote or caller price is consulted (comment 1190–1193). `lienSaleGuard` → `lienSaleDecision` (`engine/lender.ts:844–870`) shares the decision with `lienSaleStatusForLot` and names `pay_off_lien` until payoff, then `release_lien`.
- **Provisional to sale.** Result data carries `provisional`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents` from lot state (1234–1245) — ST-F3 resolved.
- **Other outlets.** Sound fruit lots have no catalog quote, so `sell_spot`/elevator/direct cannot price them; no caller price reaches cash. Refused (`sample`) fruit lots are routed to `disposePerennialFruitLot` (`perennial-blocks.ts:1257–1318`, flat `FRUIT_DISPOSAL_COST_CENTS = 2_500`, `losses`/`cash` posting) by three outlets: forced sale (`tools/registry/market-channels.ts:715–733`, **lien-checked at 715–722**), donation (`tools/registry/community.ts#disposeRefusedLotForDonation` 226–250, called at 1442, **no lien check**) and processing (`tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing` 39–63, **no lien check**). `disposePerennialFruitLot` itself has no `lienSaleGuard` (PS-03).
- **Observation.** `get_inventory` shows lot grade, `fruitSaleBasis`, and provisional fields; `sell_perennial_fruit` refusal codes are registered in `tools/tool-codes.ts` domain rejections; `FINAL_SALE_ONLY`/`QUALITY_REFUSED` next-tool guidance comes from the disposal route.

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed | ✓ | One registration; provider schema admits `lotId` via common keys (but does not require it — PS-04). |
| Reachable | ✓ | Any harvested `FRUIT-*` lot in `M/A/E`; no hidden state. |
| Executed | ✓ | All gates run before the single balanced ledger posting. |
| Effective | ✓ | Cash and inventory change by the lot's recorded book value; no caller price. |
| Observable / recoverable | ✓ | Specific codes (`INSTANT_SALE_ONLY`, `QUALITY_REFUSED`, `SALE_REQUIRES_LIEN_RELEASE`, `NO_SUCH_LOT`) + enabling tools. |
| Settled / durable | ✓ | Ledger balanced once; dispatcher idempotency prevents replay posting. |
| Repeatable / economical | △ | A second sale of the consumed lot returns `NO_SUCH_LOT`; economics provisional. |
| Outlet parity | ✗ | Donation/processing refused-disposal paths skip the lien gate (PS-03). |

## Findings

- **PS-03 (Medium):** add `lienSaleGuard` inside `disposePerennialFruitLot` so all three refused-lot outlets inherit the same collateral gate.
- **PS-04 (Low):** give `sell_perennial_fruit` a closed hand-written schema and required `lotId`/`lot_id` alternative so an empty call fails validation rather than `NO_SUCH_LOT`.

See [findings-and-fixes.md](findings-and-fixes.md). No money-mint path was found in the primary sale: `priceCentsPerUnit` is a disclosure (`round(valueCents/quantity)`) and revenue is the persisted lot value.
