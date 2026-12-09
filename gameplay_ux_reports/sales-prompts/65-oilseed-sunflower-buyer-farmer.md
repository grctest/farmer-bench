# Oilseed sunflower vs ornamental bunches - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/65-oilseed-sunflower-buyer-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the engine already separates sunflower seed (lb, oil crusher) from ornamental bunches (florist) and refuses cross-channel lots, but the dashboard never names the unit or the price basis and offers no product cards or outlet comparison.

## What the prompt asks for

- Two product cards: "Sunflower Seed - sold by the pound to the oil crusher" and "Sunflower Flowers - sold by the bunch to the florist", each with inventory and today's quote.
- A lot row with product name, unit chip (lb or bunches), quantity, grade and a best-outlet hint.
- A sale dialog whose header names the unit ("You are selling 1,200 lb") plus the per-unit quote, quantity and net.
- A unit-mismatch card with a redirect button ("This is an oilseed lot measured in pounds. The florist buys bunches - try the oil crusher").
- A price-basis tooltip explaining why per-pound and per-bunch quotes cannot be compared directly.
- One settlement per lot, and a refusal that leaves the lot unchanged.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tell seed from flower lots | no | no | no | Inventory aggregated without product names or units in `observation.ts:113`; `holdings-card.tsx:119` shows `productId` |
| Sell oilseed to the crusher | partial | partial | no | `oil_crush` channel (`markets.json`); `sell_direct` generic form |
| Sell ornamental bunches | partial | partial | no | `florist_direct` channel; `sell_direct` generic form |
| Unit named in the sale form | partial | partial | no | Schema field labels only; no unit header in `action-dialog.tsx` / `schema-form.tsx` |
| Unit-mismatch refusal with redirect | partial | partial | no | Engine gates (`src/farmbench/tools/registry/market-channels.ts`, `markets-tool-sell-spot.ts:138`); UI shows a code only |
| Price-basis explanation | no | no | no | No copy anywhere |
| Compare outlets | no | no | no | `get_market_channels` read tool only |
| One settlement per lot | partial | partial | no | Engine lot debit; the receipt is not itemized in the UI |

## Gaps

- `action-catalog.ts` maps only `sell_product`; `sell_direct` and `sell_spot` are in "More tools" with no sunflower-specific labelling.
- `TurnContext.inventory` (`observation.ts:113`) has no product name, grade or lot id, so a lot row cannot be rendered and the lot picker is empty.
- The generic form never states the unit in the dialog header and never explains the price basis; a student can easily enter a bunch quantity for a pound lot.
- Refusals show a code/message but no redirect button to the correct outlet.
- There is no comparison view between the oil crusher, direct local, CSA and florist channels.

## Proposed UX

- **Two Sunflower cards** on the farmstead: seed (lb, oil crusher quote, inventory) and flowers (bunches, florist quote, inventory), each with a "Sell" button that opens the matching outlet.
- **Lot row**: product name, unit chip ("lb" / "bunches"), quantity, grade and "Best outlet: oil crusher at $0.25/lb".
- **Sale dialog**: header "You are selling sunflower seed - 1,200 pounds"; per-pound quote; quantity with a Max chip; net; a basis note "This quote is per pound; the florist's bunch quote is a different unit".
- **Unit-mismatch card**: after a refused attempt, show "This is an oilseed lot measured in pounds. The florist buys bunches." with a "Sell to the oil crusher" button, and keep the lot in Holdings.
- **Compare outlets** drawer: a small table of outlet, unit, quote, capacity left and accepted grades, with incompatible outlets greyed out and explained.
- **Primary flow**: harvest -> inspect lot unit -> open matching product card -> compare -> sell -> settlement receipt -> next-season split note.

## Data and server needs

- Add `ProductLineView`: `productId`, `name`, `unit`, `quantity`, `grade`, `bestOutletId`, `quoteCentsPerUnit`, `lots`.
- Add `OutletQuoteView`: `channelId`, `name`, `unit`, `quoteCentsPerUnit`, `acceptedGrades`, `capacityRemaining`, `compatible` plus `incompatibleReason`.
- Include the lot unit and the price basis in the turn result envelope so the receipt can say "$0.25/lb - $300.00".
- Expose `get_market_channels` data through `TurnContext` (`protocol.ts:647`) instead of leaving it as inbox text; keep writes on the turn route.
- Preserve the existing engine `unit` on each lot in the projection; never coerce units in the client.

## Accessibility

- The unit is always spelled out ("pounds", "bunches"), never only a symbol.
- Keyboard path: Holdings -> lot -> compare -> sale dialog.
- Mismatch uses icon plus text, not colour alone; numbers use tabular figures and thousands separators.
- A short glossary explains "oilseed", "bunch" and "test weight" in plain language.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An oilseed lot and an ornamental lot are distinguishable by product name and unit alone.
- [ ] The sale dialog always names the unit and the price basis.
- [ ] An outlet that cannot accept the lot's unit refuses it with a redirect and no cash moves.
- [ ] A lot cannot be paid twice through two outlets.
- [ ] Each product card shows inventory, quote and its matching buyer.

## Core dependencies (out of scope)

- Oilseed bushel test weight, pound-per-bushel conversion and the per-pound base price are catalog/engine truth.
- Whether an oil-crusher channel and an ornamental sunflower product exist is catalog wiring.
- Grade tables per product are engine/catalog truth.
- Lot unit persistence and sale-precision rules are engine rules.
