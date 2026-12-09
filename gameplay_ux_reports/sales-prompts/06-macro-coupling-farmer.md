# Macro coupling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/06-macro-coupling-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the engine couples input quotes to commodity and energy moves through published betas and the dashboard can order inputs and read the input market, but no screen shows a linked-price chip, a coupling breakdown, an unlinked state or a margin compass.

## What the prompt asks for

- Show that input quotes are linked to commodity moves through a per-input sensitivity, in plain language.
- Teach the difference between an input's headline price and its effective cost after the adjustment.
- Make the margin consequence visible: a higher grain price is not automatically a better year.
- Be honest about missing links (for example, no energy index) instead of faking a number.
- Let the player compare buying now versus later and pick enterprises that survive both sides of the move.
- Every adjusted quote traceable to its reference price and move.
- A linked-price chip, a quote breakdown, a "Why did this cost change?" card, an unlinked state and a margin compass.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Linked-price chip on a product | no | no | no | `ShopDialog` rows show name, category and id only (`components/game/shop-dialog.tsx`). |
| Quote breakdown with reference, move, beta | no | partial | no | `get_input_market` quote data includes coupling fields (`engine/input-market.ts#macroCouplingReadout`), rendered as Inbox text. |
| "Why did this cost change?" card | no | no | no | No component explains a quote. |
| Unlinked state stated honestly | no | no | no | Nothing displays coupling status. |
| Enterprise margin two-sided view | no | no | no | `Hud` has cash/debt/NAV only. |
| Order with adjusted price preview | partial | partial | partial | `order-input` action and `ActionDialog` preview; `order_input` form in Manual. |
| Link history | no | no | no | No records view. |

## Gaps

- Shop product cards have no price, so the difference between headline and adjusted price cannot be shown.
- Coupling data is buried in a tool JSON response; `describeData` flattens it to `key: value` lines and `primitiveDetails` keeps only 20 flat primitives.
- The `unlinked` energy leg is represented by `null` betas in the engine readout; the UI has no neutral note, so the honest state cannot be communicated.
- No enterprise margin model reaches the client, so the "higher grain price can hurt" lesson has nowhere to appear.
- There is no history of reference moves or adjusted quotes, so the player cannot verify a claim.
- The order form does not show which lines produced the final unit price; the `order-input` dialog only shows schema fields.

## Proposed UX

- **Linked-price chip** on each Shop row: "Linked to corn · beta 0.18" with an info action; unlinked rows show "Not linked in this version" in a neutral style.
- **Quote breakdown drawer**: base price, reference commodity move ("corn +5%"), a sensitivity sentence ("fertilizer moves 0.18% for each 1% corn move"), adjusted price, total, and a source badge on each line.
- **Why card**: "Fertilizer rose $2.40/ton because corn rose 5%. The link is 0.18. If corn falls back, this quote is expected to follow." With a caution line for large moves and a `Hide coupling explanation` display toggle that never changes the price.
- **Unlinked state**: "Diesel is not linked to an energy index in this version" as a neutral note, never a fake 0% move.
- **Margin compass** on the HUD: enterprises listed by margin now versus margin at ±10% commodity move, with a "fragile" label where margin flips, and a `Compare` action.
- **Link history** tab: date, reference move, beta, adjusted quote per product.
- **Order dialog**: adjusted unit price, the reference move and beta that produced it, cash after.

Primary flow: Shop chip → open breakdown → read the why card → check margin compass → order with adjusted preview → receipt keeps the lines → history records the move.

## Data and server needs

- Project coupled input quotes into `TurnContext`: `referenceCommodity`, `referenceMovePct`, `betaCommodity`, `betaEnergy`, `basePriceCents`, `adjustedPriceCents`, `asOfDay`, and an explicit `linked: false` state when betas are absent.
- Add an enterprise margin projection with a commodity-move sensitivity (±10%) or a server-computed compass.
- Extend `PreviewResult` with the price build-up lines and `cashAfterCents` so the order dialog is itemized.
- Expose link history (a bounded slice of reference moves and applied adjustments) or derive it from `closeHistory` plus the beta table on the client.
- Surface `get_input_market` as a first-class view rather than Inbox text.
- Keep the beta table and calibration server-side; the client displays values, never computes its own betas.

## Accessibility

- Betas are always a sentence with an example, not only a decimal.
- Up/down moves use an arrow plus a word; no colour-only signals.
- Tables have a card view on narrow screens and a full keyboard path.
- The Why card supports plain-language mode with jargon defined.
- Reduced motion disables chart tweens; numbers remain static and readable.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every adjusted quote shows its reference commodity, move, beta and final price.
- [ ] An unlinked input (such as the energy leg) is labelled honestly, never filled with a fake zero-move claim.
- [ ] The margin card shows the two-sided effect of a commodity move.
- [ ] Hiding the coupling explanation never changes the price the player pays.
- [ ] The same seed produces the same reference moves and adjusted quotes.

## Core dependencies (out of scope)

- The reference-price series and the evening close that the coupling reads.
- The per-input beta table and the calibrated reference baseline (`engine/input-market.ts#MACRO_COUPLING_BETAS`).
- Whether an energy index exists; if not, the energy leg is out of scope and the UI must say so.
- The live input quote path that applies the adjustment to the supplier price.
