# Forage, seed and byproduct sales - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/58-forage-seed-byproduct-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `manage_forage`, `sell_forage`, `sell_bulk_lot` and `order_input` are reachable as generic tool forms, but the hay-lot, seed-input and byproduct-buyer experience the prompt describes does not exist in the dashboard.

## What the prompt asks for

- A Forage & Seed card with hay tonnes, lots held, average days in storage, seed on hand and a one-line tip.
- A Hay Lot detail screen: crop, cut date, tonnes, moisture, storage condition, an Untested or quality badge and test history.
- An RFV test flow that shows the fee, the expected quality band and the buyer quote before and after the test.
- A forage buyer dialog with buyer standing, per-ton quote, quantity with a max shortcut and a gross/fees/net settlement preview.
- A seed shop card with price, delivery estimate and a persistent "Input only - seed is not sold back" note.
- A byproduct panel with one row per lot, a "Buyer available" / "No buyer today" badge and a per-unit quote.
- Storage-age warnings, a single settlement per sale, and a settlement ticket plus journal/inbox receipt.
- Tutorial objectives for bale -> test -> sell and a plan-queue chip for a later sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bale / harvest forage | partial | partial | no | `manage_forage` (`src/farmbench/tools/registry-work-order-forage.ts:38`); no forage verb in `src/_astro/src/game/action-catalog.ts` |
| Test a hay lot (RFV) | partial | partial | no | `manage_forage` test action; only reachable through "More tools" (`tool-index-dialog.tsx`) |
| Sell hay at a quote | partial | partial | no | `sell_forage` (`src/farmbench/tools/registry/markets.ts:631`); Guided Market group maps only `sell_product` (`action-catalog.ts:311`) |
| Buy seed as an input | partial | partial | no | Shop seeds tab -> `order_input` (`src/_astro/src/components/game/shop-dialog.tsx:64`, `action-catalog.ts:283`) |
| Sell livestock byproduct | partial | partial | no | `sell_product` action and `sell_bulk_lot`; no byproduct panel |
| Inspect a stored hay lot | no | no | no | `TurnContext.inventory` collapses lots in `src/_elysia/app/src/sessions/observation.ts:113-148` |
| Settlement ticket / receipt | partial | partial | partial | `TurnResultView` envelopes only (`src/_elysia/app/src/protocol.ts:681`); `journal-panel.tsx:116`; AI runs show a tool-name transcript |
| Buyer availability and empty states | no | no | no | No market/buyer projection in `TurnContext` (`protocol.ts:647`) |

## Gaps

- `GameScreen.tsx` has no Forage & Seed card, and `action-catalog.ts` never surfaces `sell_forage`, `manage_forage`, `sell_bulk_lot` or `get_spot_quote`; they are buried in the alphabetical "More tools" index (`tool-index-dialog.tsx`).
- `TurnContext.inventory` (`observation.ts:113`) collapses lots by product and unit, so `lotId` entity pickers (`src/_astro/src/game/entity-options.ts:95`) have nothing to offer and the UI cannot show moisture, RFV, storage age or condition.
- `shop-dialog.tsx` shows only name/category/id for seed - no price, delivery day or "input only" note.
- `journal-panel.tsx` renders tool envelopes, not settlement lines. Sale results are not written to the server inbox because `isInformationalResult` (`src/_elysia/app/src/sessions/manager.ts:205`) excludes sale tools; the journal is client-side localStorage (`language.ts:117`).
- `holdings-card.tsx:119` shows one aggregated inventory row, not byproduct lots with buyer availability.
- There is no quality band, no storage-decay warning and no empty-state guidance anywhere in the flow.

## Proposed UX

- **Forage & Seed card** on the Guided farmstead: hay tonnes, lots held, average days in storage, seed on hand and the tip "Tested hay sells for what it is worth".
- **Hay Lot drawer** opened from the card or Holdings: crop, cut day, tonnes, moisture, storage condition, quality badge (Untested, or "RFV 142 - Prime"), test history and an age/decay banner.
- **Test dialog**: lab option, test fee, the band the lot might reach and a before/after quote fetched from the engine; confirm posts the fee and returns the score with one plain sentence.
- **Forage buyer dialog**: buyer name and standing, per-ton quote, quantity field with Max, and a settlement preview (gross, fees, net) before "Sell".
- **Seed shop card**: price per unit, delivery day and a permanent "Input only - seed is not sold back" line; if a player searches for a seed buyer, show "Seed is an input. Plant it instead" with a Plant action.
- **Byproduct panel**: rows for each byproduct lot with buyer-available badge, per-unit quote and a Sell button that is disabled with a reason when no buyer exists.
- **Primary flow**: open farm -> Forage card -> pick a lot -> Test (optional) -> inspect the new quote -> Sell -> preview -> confirm -> read the settlement ticket and journal line -> add "Sell after the holiday bump" to the plan tray.

## Data and server needs

- Add a per-lot `InventoryLotView` projection: `lotId`, `productId`, `productName`, `unit`, `quantity`, `valueCents`, `grade`, `testedRfv`, `storedDay`, `moisturePct`, `conditionPct`, `expiresDay`, `pledged`; keep the existing aggregate as `inventorySummary`.
- Add `MarketQuoteView` per product/channel: `channelId`, `channelName`, `unit`, `quoteCentsPerUnit`, `buyerStanding`, `buyerAvailable`, `acceptedGrades`, `capacityRemaining`, `priceBasis`.
- Add a settlement payload to `TurnResultView` (or write sale receipts to the inbox): `grossCents`, `feeCents`, `netCents`, `lotId`, `quantity`, `unit`, `quoteCentsPerUnit`.
- Extend `TurnContext` in `src/_elysia/app/src/protocol.ts` with `market` and `lots`, and expose them from `buildTurnContext` (`observation.ts:63`). Keep writes on the existing `POST /api/sessions/:id/turns` route.
- Keep engine quotes authoritative: never accept a client price, and keep seed redaction in `redactSeeds` (`observation.ts:22`).

## Accessibility

- Keyboard path: farm board -> Forage card -> lot row -> Test/Sell -> dialog -> Preview -> Confirm; dialogs already use `useFocusTrap` (`action-dialog.tsx:42`) with Escape close.
- Quality bands and buyer availability use text plus icon, never colour alone.
- Numbers use tabular figures with units ("142 RFV", "8.4 t", "$118/t"); the test-history chart has a table alternative and a text summary.
- Reduced motion disables the settlement-ticket animation; copy explains RFV and "cull" in tooltips.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can bale, test and sell hay from the Forage card without opening "More tools".
- [ ] The tested-versus-untested price difference is shown before the test fee is confirmed.
- [ ] Seed appears only as a purchase, and no screen offers to sell it.
- [ ] Each byproduct row states whether a buyer exists and at what price.
- [ ] Stored hay shows its age and a decay warning before value is lost.

## Core dependencies (out of scope)

- The RFV-to-price curve, test cost and storage spoilage rates are engine calibration; the UI only displays the score, band and quote.
- Seed being purchase-only is a core input-market rule; the UX reflects it but does not enforce it.
- Which byproducts have buyers, and their prices, are catalog and engine truth.
- Forage storage capacity and the storage-condition model come from the storage systems.
