# Macro coupling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/06-macro-coupling-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine applies per-input commodity and energy betas to input quotes and the Manual `get_input_market` tool publishes the reference move, the betas and the adjusted price, but the dashboard has no linked-price chip, no quote breakdown, no why card, no honest unlinked-diesel note and no margin compass.

## What the prompt asks for

- Show that input quotes are linked to commodity moves through a per-input sensitivity, in plain language.
- Teach the difference between an input's headline price and its effective cost after the adjustment.
- Make the margin consequence visible: a higher grain price is not automatically a better year if inputs rise too.
- Be honest about missing links (for example, no energy index yet) instead of faking a number.
- Let the player compare buying now versus later with the current linkage and pick enterprises that survive both sides.
- Keep every adjusted quote traceable to its reference price and move.
- A linked-price chip, a quote breakdown, a "Why did this cost change?" card, an unlinked state and a margin compass.
- A caution for large commodity moves: the link is a historical tendency, not a rule.
- Never adjust silently: the unadjusted base is always one tap away.
- A "hide coupling" display toggle that changes the explanation and never the price.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`), Manual (`/play`), AI cockpit (`/ai`).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Linked-price chip with reference and beta | no | partial | partial | The input quote returns `priceIndexId`, `commodityMovePct`, `betaCommodity`, `betaEnergy` and `energyMovePct` (`tools/registry/market-input-quote.ts:196`); no component renders it. |
| Quote breakdown base → move → beta → adjusted → total | no | partial | partial | `macroCouplingReadout` supplies the betas (`farmbench/engine/input-market.ts:69`) and the tool returns base and final cents (`market-input-quote.ts:84`); no UI shows the intermediate adjusted amount. |
| Why card in plain words | no | no | no | No component consumes the coupling readout; only the tool text exists. |
| Honest unlinked state for diesel's energy leg | no | partial | partial | `macroCouplingReadout` returns `energyMovePct: 0` because there is no energy ticker (`input-market.ts:81`, comment at `:97`); nothing says "not linked" rather than "0% move". |
| Margin compass and enterprise comparison | no | no | no | The only enterprise margin on screen is the flower budget (`finance-desk.tsx:727`); no per-enterprise margin model is projected. |
| Link history per product | no | no | no | No persisted per-quote line or history view; `RecordsDialog` is an id list (`records-dialog.tsx:29`). |
| Hide-coupling display toggle | no | no | no | No UI setting; no coupling surface to hide. |
| Receipt keeps the lines used | partial | partial | partial | `ActionDialog` itemizes engine preview details (`action-dialog.tsx:265`), but no coupling line is part of the preview contract. |
| Base price always one tap away | no | partial | partial | `basePriceCents` is in the tool output (`market-input-quote.ts:134`); the UI has no quote to expand. |
| Same seed, same reference moves and quotes | yes | yes | yes | The commodity move reads the seeded close and profile (`input-market.ts:99`); the quote path is deterministic. |

## Gaps

- No input-market projection exists in `TurnContext.desks` (`observation.ts:605`), so the coupling data never reaches a component; only Manual/AI tool text carries it.
- The Shop lists products with no price at all (`shop-dialog.tsx:159`), so the chip has nowhere to attach.
- The Market desk "Input prices" card reads the commodity close table filtered by input names (`market-desk.tsx:119`), not the input market, so it cannot show a coupled fertilizer quote.
- The energy leg is reported as `0` (`input-market.ts:81`), which is indistinguishable from a real zero move. The prompt's honest-unlinked requirement needs an explicit `energyLinked: false` or a null move.
- No why card: the sentence with an example ("moves 0.35% for each 1% corn move") is absent, so beta is only a decimal in tool output.
- No margin compass: enterprise margin before/after a commodity move needs an engine economics read that does not exist for anything except flowers.
- No link history and no "hide coupling" toggle; neither is stored anywhere.
- Nothing attributes a price change after an order; the receipt cannot reproduce the lines because the preview does not carry them.
- The big-move caution and "historical tendency, not a rule" are absent from all copy.

## Proposed UX

- **Shop card** gains one line: `Fertilizer  $412/ton` with a chip `Linked to corn · ×0.35` and an info action. The chip is the only new element on the card; the price is the headline.
- **Quote drawer** (`Details`) builds the price: catalog base, reference move ("corn +5%"), sensitivity sentence ("Fertilizer moves 0.35% for each 1% corn move"), adjusted price, then supplier standing and bulk discount, then the final. Each line has a source badge and an as-of day. If a commodity move is large, a caution line: "The link is a historical tendency, not a rule."
- **Energy leg**, always shown separately: "Energy index: not available in this version. The energy adjustment is not applied." Never a silent zero. If a future energy ticker exists, the line becomes a real move with the same format.
- **Why card** behind `Why?`: "Fertilizer is up $2.40/ton because corn is up 5%. The link is 0.35. If corn falls back, this quote is expected to follow." One sentence, the numbers, the caveat.
- **Base one tap away:** a `Show base price` toggle reveals the unadjusted catalog price beside the adjusted one, without changing anything else.
- **Hide coupling** toggle in the drawer footer: it collapses the explanatory lines only; the price and the order do not change, and the toggle state is announced.
- **Margin compass** in the Money desk once enterprise economics exists: a list of enterprises with margin now versus margin at ±10% commodity move, and a `fragile` label where the margin flips. Until then the panel is not shown rather than faked.
- **Link history** in the Info desk: a small per-product table - date, reference move, beta, adjusted quote - bounded and read-only.

## Data and server needs

- A bounded `desks.inputs` projection per product: `basePriceCents`, `unit`, `priceIndexId`, `referenceProductId` (corn), `referenceMovePct`, `betaCommodity`, `betaEnergy`, `energyLinked` and `energyMovePct` (null when unlinked), `couplingAdjustmentCents`, `adjustedUnitPriceCents`, `finalUnitPriceCents`, supplier standing multiplier, shock multiplier, `priceProvenance`, `asOfDay`.
- Most values already exist inside `inputMarketQuote` (`market-input-quote.ts:84`); the work is a typed projection plus an honest null for the energy leg instead of `0` (`input-market.ts:81`).
- The margin compass needs per-enterprise revenue and input-cost projections from the engine; only the flower budget is projected today (`finance-desk.tsx:727`). This is a core dependency, not frontend work.
- Link history needs either a persisted quote-line record or a bounded derivation from `closeHistory` plus the beta table; if neither is available, say so and omit the panel.
- The receipt must carry the same line keys as the preview; extend the preview details contract rather than parsing free text.
- The hide-coupling preference belongs in `ui-state.ts` with the other persisted display keys.
- The unit comes from the product catalog (`base_price.unit`), and the reference move must be labelled with its own unit and base.

## Accessibility

- Betas are always a sentence with an example, never only a decimal.
- Up/down moves use an arrow plus a word; no colour-only signal.
- The quote drawer is keyboard reachable, traps focus, and returns it to the Shop card.
- Narrow layouts use a card view of the same lines; tables get captions and scope headers.
- Plain-language mode links "beta", "basis" and "index" to `GLOSSARY` entries where they exist.
- Reduced motion disables any chart tween; the margin compass is a labelled list.

## Player mental model and learnability

- **Prerequisites:** the student has seen a commodity price move and has bought an input.
- **Likely misconception:** the input price is independent of grain, or a higher grain price is always better. The why card must show that corn up raises both revenue and fertilizer cost.
- **First success:** open a linked quote, read the beta as a sentence, and see the base price one tap away.
- **Teaching order:** linked-price chip, quote breakdown, why card, base toggle, then (when it exists) the margin compass and a link alert.
- **Safe practice:** the quote and margin card are read-only, and "hide coupling" only hides the explanation, never changes the price.

## Usability risks

- **Reading beta as a guarantee** - prevention: the beta is phrased with an example and a caution for large moves; recovery: the link history shows what actually happened.
- **Assuming diesel is linked to energy** - prevention: the unlinked state says so plainly; recovery: it uses the base price and offers no fake explanation.
- **Losing the base price under the adjustment** - prevention: the unadjusted base stays one tap away; recovery: the receipt keeps every line used.
- **Trusting an adjusted quote that moved overnight** - prevention: an as-of day on every line and a stale marker when the move predates the current close; recovery: refresh before ordering.

## Emotional experience and pacing

- **Before:** curiosity - why did fertilizer move today?
- **During:** an "aha" as the connection is explained, not a fog of numbers.
- **After:** insight - the margin is what is left in the middle.
- **Peak and ending:** the why card that explains a cost change is the peak; the margin compass after a move is the ending.

## Juice and feedback moments

- **Linked-price chip** (level 1): the chip names the reference commodity and beta; reduced motion: same; sound: none.
- **Why card** (level 1): one plain sentence with the numbers and a source badge; reduced motion: same; sound: none.
- **Margin compass shifts** (level 2): the enterprise marker moves toward fragile; reduced motion: static list with labels; sound: none.

## Open questions

- Is a beta understandable without a chart, or does the sentence plus example suffice?
- Do students trust the coupling more or less when unlinked diesel is shown honestly?
- Should hiding coupling persist across sessions for clarity, or reset each visit?

## Acceptance criteria

- [ ] A student can order an input without reading JSON or a tool name.
- [ ] The order keeps its preview and confirmation before cash moves.
- [ ] The adjusted quote and its explanation are visible in the receipt and can be inspected later.
- [ ] Every adjusted quote shows its reference commodity, move, beta and final price.
- [ ] An unlinked input (the energy leg) is labelled honestly, never filled with a fake zero-move claim.
- [ ] The margin card, when present, shows the two-sided effect of a commodity move.
- [ ] Hiding the coupling explanation never changes the price the player pays.
- [ ] The same seed produces the same reference moves and the same adjusted quotes.

## Core dependencies (out of scope)

- The reference-price series and the evening close that the coupling reads (`input-market.ts:99`).
- The per-input beta table and the calibrated reference baseline (`input-market.ts:52`).
- Whether an energy index exists; if not, the energy leg is out of scope and the UI must say so.
- The live input quote path that applies the adjustment to the supplier price (`input-market.ts:759`).
- Enterprise economics that turn coupled input costs into margins for the compass.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No input-market projection exists in `TurnContext.desks` (`observation.ts:605`), so the coupling data never reaches a component; only Manual/AI tool text carries it.
  - The Shop lists products with no price at all (`shop-dialog.tsx:159`), so the chip has nowhere to attach.
  - The Market desk "Input prices" card reads the commodity close table filtered by input names (`market-desk.tsx:119`), not the input market, so it cannot show a coupled fertilizer quote.
  - The energy leg is reported as `0` (`input-market.ts:81`), which is indistinguishable from a real zero move. The prompt's honest-unlinked requirement needs an explicit `energyLinked: false` or a null move.
  - No why card: the sentence with an example ("moves 0.35% for each 1% corn move") is absent, so beta is only a decimal in tool output.
  - No margin compass: enterprise margin before/after a commodity move needs an engine economics read that does not exist for anything except flowers.
  - No link history and no "hide coupling" toggle; neither is stored anywhere.
  - Nothing attributes a price change after an order; the receipt cannot reproduce the lines because the preview does not carry them.
  - The big-move caution and "historical tendency, not a rule" are absent from all copy.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
