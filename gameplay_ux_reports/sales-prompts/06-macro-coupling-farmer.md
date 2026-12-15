# Macro coupling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/06-macro-coupling-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Market desk's new "Input price split" lists each input's catalog base price and honestly says the beta and adjusted quote are not published (`market-desk.tsx:807-869`), but the per-product decomposition of `get_input_market` lives in a nested `products` array (`market-input-quote.ts:180-198`) that the flat inbox projection cannot carry (`sessions/manager.ts:337-350`), so no player surface shows the coupling sentence, Why card, margin compass, link alert or hide toggle. The panel is functional and honest at the base-price layer; the link the prompt is about is not yet learnable from it.

## What the prompt asks for

- Show that input quotes are linked to commodity moves through a per-input sensitivity, in plain language.
- Teach the difference between an input's headline price and its effective cost after the market adjustment.
- Make the margin consequence visible: a higher grain price is not automatically a better year if inputs rise too.
- Be honest about missing links (for example, no energy index yet) instead of faking a number.
- Let the player compare buying now versus later with the current linkage, and pick enterprises that survive both sides of the move.
- Keep the explanation inspectable: every adjusted quote can be traced back to its reference price and move.
- Guided Farm: the Margin card, the Shop quote drawer's "linked to markets" line, a "Why did this cost change?" coach card and the journal Alerts tab.
- Manual: the input market quote read, the enterprise economics report, and Records → Inputs → Price links.
- AI cockpit: a decision card showing the model reading a commodity move, the coupled input quote and the resulting purchase or enterprise choice.
- Bounded quantities, a product picker with beta in words, a link alert, a hide-coupling toggle, and full keyboard and 360 px support.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Linked-price chip on a Shop card | no | no | no | The Shop lists name, category, catalog price and stock only (`shop-dialog.tsx:61-77,541-557`). |
| Quote breakdown (base, move, beta, adjusted) | partial | partial | partial | The Market desk panel shows the base always and the other lines only when a flat readout row exists (`market-desk.tsx:812-863`); the tool publishes them nested (`market-input-quote.ts:180-198`). |
| Per-product decomposition reaches a surface | no | partial | partial | Nested `products` never reach structured `details` (`sessions/manager.ts:337-350`); raw JSON is inspectable in the Manual inbox (`inbox-card.tsx:135-144`) and the transcript only. |
| Why card in plain words | no | no | no | No coupling explanation exists beyond the note at `market-desk.tsx:865-868`. |
| Reference commodity named | no | no | no | The panel says "market" (`market-desk.tsx:834,839`); the move is computed from corn alone (`markets.ts:2046-2052`, `input-market.ts:94-112`). |
| Honest unlinked / energy state | partial | partial | partial | The readout returns `energyMovePct: 0` (`input-market.ts:69-83`) and the panel would print "energy β 0.25 · move 0%" as if real (`market-desk.tsx:842-849`); no text says there is no energy index. |
| Margin card with the two-sided effect | no | no | no | No enterprise margin surface; only futures margin (`market-depth.tsx:1226-1325`) and a dairy mg/head label (`animals-desk.tsx:739`). |
| Compare enterprises / margin compass | no | no | no | No comparison surface exists in the desks. |
| Link history | no | no | no | No record kind or desk section stores price links. |
| Order preview with adjustment lines | partial | partial | partial | The summary shows catalog unit price, cost estimate, cash after and delivery (`action-summary.ts:96-99,119-158`) but no coupling line; the preview stage exists (`action-dialog.tsx:86,457-511`). |
| Receipt repeating the exact lines | partial | partial | partial | The receipt stage exists (`action-dialog.tsx:86`) but carries no base, move or beta lines. |
| Hide-coupling display toggle | no | no | no | No toggle exists anywhere. |
| Link alert | no | no | no | The Alerts tab exists (`journal-panel.tsx:31,137-141`) but has no price-link kind; supply-shock and market-report alerts only point at `get_input_market` (`observe-alerts.ts:4450-4452`). |
| Base price one tap away | yes | yes | partial | Base sits beside every split row (`market-desk.tsx:821-826`) and on the Shop card (`shop-dialog.tsx:551-553`); the cockpit has raw output only. |
| Same seed, same moves and quotes | yes | yes | yes | The evening close is seeded (`markets.ts:588-647`) and the beta table is constant (`input-market.ts:59-66`). |

## Gaps

- The one new surface is on the Market desk, not the Shop: no chip or drawer hangs off the Shop card (`shop-dialog.tsx:541-557`), and the split is only reached through the Farm Office desk registry (`office-dialog.tsx:266`).
- The decomposition is published per product but dropped by the flat details projection - `InboxEntryView.details` is primitives only (`protocol.ts:3264`; `sessions/manager.ts:337-350`), and `macro-split.test.ts:38-44` pins that nested payload details never fabricate a split.
- The panel's beta lines are therefore unreachable in practice, and no test renders the panel with rows: `game-desks.test.ts:546-549` renders `MarketDesk` with `products: []`, and the whole block hides when there are no input rows (`market-desk.tsx:805`).
- The reference commodity is never named, and the engine only reads corn (`markets.ts:2046-2052`), so "market" overstates a corn-only link (`market-desk.tsx:834,839`).
- A published `betaEnergy` would render "energy β 0.6 · move 0%" (`market-desk.tsx:842-849`) even though the energy leg has no ticker and prices at zero by construction (`input-market.ts:76-82,94-98`) - the fake zero the prompt forbids.
- The Shop shows the catalog base (`shop-dialog.tsx:65-73`), while an order charges the macro-, shock- and standing-adjusted quote (`input-market.ts:751-802`); the two numbers can differ with no explanation on either surface.
- No Why card, linked chip, margin compass, enterprise comparison, link history, hide toggle or link alert exists anywhere.
- The diesel card still says the supply-shock and macro split behind the move is not published (`equipment-desk.tsx:902-919`), and the nitrogen planner prices at the fertilizer market quote with no coupling sentence (`input-plan.ts:554,569-577,645`).
- The split list caps at 12 rows with no "show all" (`market-desk.tsx:812`), and there is no as-of day or large-move caution on any quote line.

## Proposed UX

- **Bring the split to the Shop.** Keep the Market desk panel as the audit view and add a linked-price chip to each Shop input card: `Linked to corn · moves 0.35% per 1% corn` from the published beta, with one info action. No new panel until the chip is opened.
- **Quote drawer.** Opened from the chip: base price, reference move (`corn +5%`), the sensitivity sentence, adjusted price, total, a source badge per line and the as-of day; the unadjusted base stays in the same drawer.
- **Why card.** `Fertilizer rose $2.40/ton because corn rose 5%. The link is 0.35. If corn falls back, this quote is expected to follow.` One sentence, the numbers, and a "historical tendency, not a rule" caution for large moves.
- **Name the reference.** Replace "market" in the split row with the index the quote actually uses (`corn` today), and say so once in the panel heading.
- **Energy note.** `The energy leg is in the price table, but no energy index is published in this version, so it contributes $0 today.` Never print a bare "move 0%".
- **Margin card** on the HUD: enterprises with margin now and at ±10% corn, a `fragile` label where margin flips, and the attributed line `Corn +5% raised revenue by $X and fertilizer cost by $Y, net +$Z`.
- **Hide-coupling toggle.** `Hide explanation only - price unchanged`, with the final price pinned beside it; the receipt still lists the applied adjustment.
- **Link alert.** A bounded, unit-labelled threshold on the adjusted quote that creates a Deadline row with the enabling Order action.
- **Order preview and receipt.** Repeat base, reference move, beta, adjusted unit price, total and cash after in both, so the paid number is reproducible.
- **Primary flow.** Shop chip → drawer → Why card → margin card → order preview → receipt → link history; Escape closes the drawer and returns focus to the card.

## Data and server needs

- Project the per-product decomposition as a bounded structured field (or a dedicated route) instead of relying on inbox `details`, which are primitives only (`protocol.ts:3264`); the quote already carries `priceIndexId`, `commodityMovePct` and the betas (`market-input-quote.ts:180-198`).
- Publish the reference index display name per product; the move is currently corn-only (`markets.ts:2046-2052`).
- Publish the energy index or an explicit `energyIndex: null` with the reason beside `betaEnergy` (`input-market.ts:76-82`).
- An as-of day on every quote, so a stale move cannot look live.
- Enterprise margin inputs and outputs, with the coupling multiplier applied per input line.
- A link-history record (day, reference move, beta, adjusted quote) and a link-alert record and tool.
- Receipt lines for each applied adjustment, matching the preview.

## Accessibility

- Betas must read as a sentence with an example, not the current decimal (`market-desk.tsx:839`).
- The split note and source badge are 10 px (`market-desk.tsx:818,865`), below the 12 px floor for play text; raise them.
- Up/down moves need an arrow plus a word; the panel prints a signed percentage with no direction word (`market-desk.tsx:834`).
- The split is a plain `ul` with no row-level focus target or keyboard path (`market-desk.tsx:808-811`); the chip and drawer flow must be fully keyboard operable with Escape and focus return.
- Tables need a card view at 360 px; the split wraps (`market-desk.tsx:815`) but has no narrow-screen test.
- Reduced motion: the panel has no motion, which is fine; any margin-compass tween must be disabled under `prefers-reduced-motion`.
- Beta must be read aloud as its sentence, not only the decimal, and colour must never be the only carrier of a move.

## Player mental model and learnability

- **Prerequisites:** the student has seen a commodity price move and bought an input.
- **Likely misconception:** the input price is independent of the grain price, or a higher grain price is always better. The Why card must show that corn up raises both revenue and fertilizer cost.
- **First success:** today it is only "I see the base price and an honest not-published note"; it should be opening a linked quote, reading the beta in a sentence, and seeing one enterprise's margin move on both sides.
- **Teaching order:** linked-price chip, quote breakdown, Why card, margin compass, then a link alert.
- **Safe practice:** the quote, split and margin card are read-only, and "hide coupling" only hides the explanation, never changes the price.

## Usability risks

- **Reading beta as a guarantee** - prevention: phrase it with an example (`moves 0.35% for each 1% corn move`) and caution on large moves; recovery: the link history shows what actually happened.
- **Believing diesel is linked to energy** - prevention: the energy line says the beta exists but no energy index is published and shows no move; recovery: the base price stands and no explanation is invented. Today the panel would show a real-looking 0% (`market-desk.tsx:842-849`).
- **Trust risk - Shop price versus charged price** - prevention: the Shop card and order preview show the same adjusted number with the base beside it (`shop-dialog.tsx:65-73` versus `input-market.ts:751-802`); recovery: the receipt itemizes every adjustment.
- **Hiding coupling mistaken for a discount** - prevention: the toggle says `hide explanation only - price unchanged` with the price pinned; recovery: the receipt lists what was applied.
- **A missing energy leg read as zero** - prevention: the neutral "not linked in this version" note; recovery: the Why card explains the absence instead of inventing a source.

## Emotional experience and pacing

- **Before:** curiosity - why did fertilizer move today?
- **During:** an "aha" as the connection is explained, not a fog of numbers.
- **After:** insight - the margin is what is left in the middle.
- **Peak and ending:** the Why card that explains a cost change is the peak; the margin compass after a move is the ending.

## Juice and feedback moments

- **Input price split row** (level 1): the source badge and base → quote change are the only feedback today; keep it an instrument and add a quiet number transition when the quote changes; reduced motion: the same static row; sound: none.
- **Linked-price chip** (level 1): names the reference commodity and beta; reduced motion: same; sound: none.
- **Why card** (level 1): one plain sentence with the numbers and a source badge; reduced motion: same; sound: none.
- **Margin compass shifts** (level 2 in Guided Farm, level 1 in Manual, 0-1 in the cockpit): the enterprise marker moves toward fragile; reduced motion: static list with labels; sound: none.

## Open questions

- Is a beta understandable without a chart, or does the sentence plus example suffice?
- Do students trust the coupling more or less when the missing energy index is shown honestly?
- Should the split live on the Market desk, the Shop, or both - and should hiding coupling persist across sessions?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every adjusted quote shows its reference commodity, move, beta and final price.
- [ ] An unlinked input (such as the energy leg) is labeled honestly, never filled with a fake zero-move claim.
- [ ] The margin card shows the two-sided effect of a commodity move.
- [ ] Hiding the coupling explanation never changes the price the player pays.
- [ ] The same seed produces the same reference moves and the same adjusted quotes.
- [ ] No raw tool id, JSON or product id appears on the Shop card or dialog; each input reads by its name and unit.
- [ ] The order preview shows base, reference move, beta and final price together, and the receipt repeats the exact lines.
- [ ] An unlinked input is labeled honestly with no fabricated zero move, and hiding the coupling visibly leaves the price unchanged.
- [ ] Quantity and alert thresholds are bounded and unit-labelled, and the Why card is reachable from the order dialog.
- [ ] At 360 px the quote breakdown and margin list have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The reference-price series and the evening close that the coupling reads (`markets.ts:588-647`).
- The per-input beta table and the calibrated reference baseline (`input-market.ts:51-66`); the coefficients are provisional until calibration.
- Whether an energy index exists; it does not today (`input-market.ts:94-98`), and the UI must say so.
- The live input quote path that applies the adjustment to the supplier price (`input-market.ts:751-802`).
- A structured projection of the per-product decomposition to the player; until then only the base price is honestly showable.
