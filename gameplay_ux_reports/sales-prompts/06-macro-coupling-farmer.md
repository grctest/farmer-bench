# Macro coupling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/06-macro-coupling-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, leaning toward not supported on the teaching surface. The client already models the exact numbers the prompt wants: `InputPriceSplitRow` carries `marketMovePct`, `betaCommodity`, `betaEnergy`, `energyMovePct`, `supplierFactor` and `supplyFactor` (`input-price-split.ts:8-21`), assembled only from published `get_input_market` readouts (`:31`, `:64-96`). But the market desk calls the splitter (`market-desk.tsx:943`) without rendering those lines, and no "Why did this cost change?" card, margin compass or price-link history exists. Worse, the splitter omits absent betas entirely (`:89-94`), which is honest in code but reads as "no link" on screen rather than the prompt's required "not linked in this version" note.

## What the prompt asks for

- Show input quotes linked to commodity moves through a per-input sensitivity, in plain language.
- Teach headline price versus effective cost after the market adjustment.
- Make the margin consequence visible: a higher grain price is not automatically a better year.
- Be honest about missing links (e.g. no energy index) instead of faking a number.
- Let the player compare buying now versus later and pick enterprises that survive both sides.
- Keep the explanation inspectable: every adjusted quote traces to its reference price and move.
- Provide a linked-price chip, quote breakdown, Why card, unlinked state, margin compass and link history.
- Preview base, reference move, beta and final price together; the receipt repeats the exact lines.
- Give AI mode a decision card showing the model reading a commodity move and the coupled input quote.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Reference move and beta published | partial | partial | no | `input-price-split.ts:15-17`, `:75-82`; only from `get_input_market` inbox `:31`, `:64-67` |
| Linked-price chip on a Shop card | no | no | no | Shop shows price/stock only `shop-dialog.tsx:91-96`; splitter called at `market-desk.tsx:943` |
| Quote breakdown with base, move, beta, final | no | no | no | Split rows built `input-price-split.ts:83-96` but not rendered as a surface |
| Plain-language Why card | no | no | no | No such component; generic preview `action-dialog.tsx:506-555` carries no beta line |
| Honest unlinked state ("not linked in this version") | no | no | no | Absent betas are omitted `input-price-split.ts:89-94`, not labelled |
| Unadjusted base one tap away | no | no | no | `basePriceCents` exists `:12`, `:73-74` but no toggle or breakdown UI |
| Margin compass / two-sided effect | no | no | no | No margin rows in `market-desk.tsx` (repo grep finds none) |
| Link history table | no | no | no | No price-link view in Records |
| Order preview repeats adjustment lines | partial | partial | no | Shared deal block `action-dialog.tsx:753`; generic preview `:506-555` |
| Receipt repeats exact lines with as-of day | partial | partial | no | Generic receipt `action-dialog.tsx:969-1129`; lines from details `:1006` |
| Quantity and threshold bounded, unit-labelled | partial | partial | no | Order picker `shop-dialog.tsx:696`; no beta-aware threshold field |
| AI commodity-to-quote decision card | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool `:332`; no beta payload |

## Gaps

- The split is computed but never shown. `inputPriceSplitRows` returns full rows (`input-price-split.ts:48-99`) and the market desk calls it (`market-desk.tsx:943`), yet no component renders `marketMovePct`, `betaCommodity` or `betaEnergy` as a readable line.
- There is no Why card. The only explanatory surface near an order is the generic dry-run preview (`action-dialog.tsx:506-555`), which carries no reference move or beta sentence.
- Missing links are silent, not honest. The splitter omits absent betas (`input-price-split.ts:89-94`), so an unlinked input looks identical to a linked one with no move; the prompt explicitly forbids a fake "0.0%" but the UI currently gives no text at all.
- No base-price toggle: `basePriceCents` is carried (`input-price-split.ts:12`, `:73-74`) but never displayed beside the adjusted quote.
- No margin compass: there is no enterprise-margin view in the market desk, so the two-sided effect of a commodity move cannot be taught.
- No link history exists in Records, so the "what actually happened" recovery path is unavailable.
- The AI trace humanizes but still prints the raw tool (`decision-trace-panel.tsx:149`, `:332`) and has no commodity-move or beta payload.

## Proposed UX

- **Linked-price chip** on each Shop input row: `Linked to corn · beta 0.18`, with an info action opening the quote breakdown.
- **Quote breakdown** as a definition list: `Catalog base $410/ton`, `Corn +5%`, `Fertilizer moves 0.18% per 1% corn`, `Adjusted $421/ton`, each with a source badge and as-of day; a `Show base only` toggle is labelled `hide explanation only - price unchanged`.
- **Why card**: `Fertilizer rose $2.40/ton because corn rose 5%. The link is 0.18. If corn falls back, this quote is expected to follow.` with a caution that beta is a historical tendency, not a rule.
- **Unlinked state**: `Diesel is not linked to an energy index in this version.` shown as a neutral note with only the base price and no invented move.
- **Margin compass**: enterprises listed by margin now versus margin at ±10% commodity move, with a `fragile` label where the margin flips; a text summary sits beside the list.
- **Link history**: a small table per product (date, reference move, beta, adjusted quote) under Records -> Inputs -> Price links, with a card view at 360 px.
- **Order dialog** reusing the shared preview + receipt: base, reference move, beta and final price together beside the quantity, with the Why sentence one tap away; the receipt repeats the exact lines and as-of day.
- **Empty states**: `No price links published for this input` and `No reference move today - using the base price`.
- **Manual**: keep the quote and order forms; render the same breakdown and link history from published data.
- **AI cockpit**: a decision card — model reads a commodity move, sees the coupled quote, chooses purchase or enterprise — with reference, beta and adjusted price in the trace.

## Data and server needs

- Publish, per input, a reference commodity id, observed move, as-of day, commodity beta, energy beta and adjusted quote, with a flag for "not linked" rather than an omitted field (`input-price-split.ts:89-94`).
- Publish the reference-price series and the evening close the coupling reads; if no energy index exists, say so in the view.
- Publish enterprise margin rows under ±10% moves, or name them not published; do not let the UI estimate margins.
- Publish a bounded link-history table so receipts can be reproduced.
- Redaction: reference moves and betas are public market state; keep any negotiated supplier terms behind the quote detail and out of shared views.

## Accessibility

- Betas are expressed as a sentence with an example, not only a decimal.
- Up/down moves use arrow plus word; no colour-only signals.
- Tables have a card view on narrow screens and a full keyboard path.
- The Why card is readable in plain-language mode with jargon defined.
- Reduced motion disables any chart tween; the compass keeps its labels.
- Keyboard path: Shop card -> quote drawer -> Why card -> order -> Review -> receipt, with Escape closing the drawer and focus returning to the card; the compass is a list reachable by arrow keys.
- At 360 px the breakdown and history render as card lists with no horizontal overflow, steppers keep 44 px targets, axe is clean for serious/critical, and beta is read as its sentence.

## Player mental model and learnability

- **Prerequisites:** the student has seen a commodity price move and bought an input.
- **Likely misconception:** the input price is independent of the grain price, or a higher grain price is always better. The Why card must show that corn up raises both revenue and fertilizer cost.
- **First success:** open a linked quote, read the beta in a sentence, and see one enterprise's margin change on both sides.
- **Teaching order:** linked-price chip, quote breakdown, Why card, margin compass, then a link alert.
- **Safe practice:** quote and margin card are read-only, and `hide coupling` only hides the explanation, never changes the price.

## Usability risks

- **Reading beta as a guarantee** - prevention: beta is phrased with an example and a caution for large moves; recovery: the link history shows what actually happened.
- **Assuming diesel is linked to energy** - prevention: the unlinked state says so plainly; recovery: base price only, no fake explanation.
- **Losing the base price under the adjustment** - prevention: the unadjusted base stays one tap away; recovery: the receipt keeps every line used.
- **An unlinked input shown with a 0% adjustment** - prevention: an explicit `not linked in this version` note and no fabricated move (`input-price-split.ts:89-94` omits the field, which the UI must phrase, not silently blank); recovery: the Why card explains the absence.
- **Hiding coupling mistaken for a discount** - prevention: toggle labelled `hide explanation only - price unchanged` with the final price pinned beside it; recovery: the receipt lists the adjustment actually applied.

## Emotional experience and pacing

- **Before:** curiosity - why did fertilizer move today?
- **During:** an "aha" as the connection is explained, not a fog of numbers.
- **After:** insight - the margin is what is left in the middle.
- **Peak and ending:** the Why card is the peak; the margin compass after a move is the ending.

## Juice and feedback moments

- **Linked-price chip** (level 1): chip names the reference commodity and beta; reduced motion: same; sound: none.
- **Why card** (level 1): one plain sentence with numbers and a source badge; reduced motion: same; sound: none.
- **Margin compass shifts** (level 2): the enterprise marker moves toward fragile; reduced motion: static list with labels; sound: none.

## Open questions

- Is a beta understandable without a chart, or does sentence plus example suffice?
- Do students trust the coupling more or less when unlinked diesel is shown honestly?
- Should `hide coupling` persist across sessions for clarity, or reset each visit?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every adjusted quote shows reference commodity, move, beta and final price.
- [ ] An unlinked input is labelled honestly, never filled with a fake zero-move claim.
- [ ] The margin card shows the two-sided effect of a commodity move.
- [ ] Hiding the explanation never changes the price paid.
- [ ] The same seed produces the same reference moves and adjusted quotes.
- [ ] No raw tool id, JSON or product id appears on the Shop card or dialog.
- [ ] The order preview shows base, move, beta and final together, and the receipt repeats the lines.
- [ ] Quantity and alert thresholds are bounded and unit-labelled, and the Why card is reachable from the dialog.
- [ ] At 360 px the breakdown and margin list have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The reference-price series and evening close, the per-input beta table and calibrated baseline, and the live input-quote path that applies the adjustment.
- Whether an energy index exists; if not, the energy leg is out of scope and the UI must say so.
- Enterprise economics models that turn coupled input costs into margins; the UI renders published margins only.
