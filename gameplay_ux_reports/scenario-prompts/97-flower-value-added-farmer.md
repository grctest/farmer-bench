# Flower value-added farmer (bouquets, wreaths, dried stems) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/97-flower-value-added-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - bouquet, wreath and dried-flower lines exist with capital, daily capacity, yield ratios and dated shelf life, the Processing desk shows line capacity, batch aging clocks, a one-hop lot inspector, a read-only sale panel, packing-line comparisons and the florist bench, and Night applies the expiry haircut exactly once; but there is no packaging control, no lineage drawer to the raw stem lot or field, no shelf-life board, no outlet acceptance view and no flower-workshop orientation.

## What the prompt asks for

- See the workshop state: raw and finished lots, line ids and capacity, shelf life remaining, spoilage, prices and the next enabling step.
- Secure raw stems: harvest and process a stem lot with a grade, a unit, provenance and one-time consumption.
- Build lines deliberately: a postharvest line and a processing line with catalog validation, capital cost, NAV presence, unique ids and daily capacity.
- Batch with intent: turn stems into bouquets, wreaths or dried products with a yield ratio, integer quantities, labour and energy charges, per-line per-day capacity and a bounded batch count.
- Package and manage shelf life: dated shelf life, a one-time expiry haircut, and packaging that changes state rather than being a label.
- Sell finished goods: direct and specialty outlets that reject spoiled or untraceable goods and ignore any price the player types.
- Keep lineage and spoilage honest: finished-good lineage back to a raw stem lot, spoilage observable, and a spoiled batch never re-sold or haircut twice.
- Repeat profitably: a second batch and sale cycle across a year boundary.
- End a batch, package or sale in place with the finished lot id, quantity and unit, shelf-life date, labour and energy lines and the settled or estimated price, plus "Run another batch".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Workshop state: lines, capacity, lots, shelf life, prices | partial | yes | no | Processing desk: line cards with used/capacity and next best action (`processing-desk.tsx:296-397`), capacity planner (`:398-467`), packhouse (`:469-560`), florist bench (`:818`) |
| Raw stems with grade, unit, provenance, consumed once | partial | yes | no | Packhouse flower grading (`postharvest.ts:91-92,483-486`); batch consumes its source lot and records `sourceLotId` (`processing-desk.tsx:371-380`); flower lots are bunches, not stems (`flower-contract.ts:25-26`) |
| Build lines with capital, NAV, ids and daily capacity | yes | yes | no | `build_processing_line` curated with a kind field (`action-catalog.ts:805-812`, `action-fields.ts:714-716`); line profiles with capital and capacity (`value-added-processing.ts:158-198`); postharvest line build is a specialist form (`crop-animal-expansion.ts:80`) |
| Batch builder with preview, capacity and cost | yes | yes | no | Processing batch wizard with line, lot, quantity and preview (`processing-batch-wizard.tsx:31-371`); `batchPreview` caps at remaining capacity and warns (`processing-plan.ts:543-620`); compare strip (`:377-397`) |
| Packaging changes state | no | partial | no | `packaged` is a boolean on the tool (`value-added-processing.ts:131,137`) and posts a packaging cost (`:942-1008`); the guided form exposes only line and lot (`action-catalog.ts:797-804`); packaging state is not projected on the wire |
| Dated shelf life and one-time haircut | yes | yes | no | Aging clock gauge and sentence per line (`processing-desk.tsx:158-196,366`); Night haircut once with a 60% spoilage share (`value-added-processing.ts:295,1110-1195`); expiry and expired notices (`:1202-1225`) |
| Sell finished goods, acceptance, settled price | partial | yes | no | Read-only sale panel with register price, estimated revenue, lien gate and salvage (`processing-desk.tsx:197-294`); guided `sell_direct` (`action-catalog.ts:814-821`); engine price per kg (`value-added-processing.ts:200-208`); traceability gate in the sale gate (`sale-estimate.ts:188-230`) |
| Lineage to the raw stem lot and field | partial | partial | no | Lot inspector shows source lot, made day, age, shelf, grade and value (`processing-desk.tsx:371-380`); `get_lot_provenance` is a specialist read tool (`quotes.ts:616-618`); no field step, no drawer |
| Spoilage observable, no re-sale, no second haircut | partial | partial | no | Spoiled count per line (`processing-desk.tsx:359-362`); salvage line (`:248`); disposal tool (`value-added-processing.ts:1230-1270`); notices go to the inbox, not the board |
| Repeat cycle across a year boundary | partial | yes | no | Batches carry `producedYearIndex` and shelf life can exceed a year (`dried_flowers` 365 days, `value-added-processing.ts:184-198`); no recap of spoilage avoided versus suffered |
| In-dialog receipt with lot, shelf date and costs | partial | partial | no | Generic receipt with money lines and a seal (`action-dialog.tsx:884-940`); no shelf-life date line |
| Empty state | yes | n/a | n/a | "No processing lines built - build one from the quick actions below, then batches can choose it here." (`processing-desk.tsx:763-766`) |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists.

## Gaps

- **There is no Workshop desk.** The flower maker works inside a generic Processing desk (`processing-desk.tsx:691-830`) with the Florist bench appended (`:818`); nothing orients a bouquet, wreath or dried-stem maker.
- **Packaging is invisible.** The `packaged` boolean exists on the engine (`value-added-processing.ts:131,137`) and costs money when set (`:942-1008`), but the guided form never offers it (`action-catalog.ts:797-804`) and the packaging state is not on the wire, so the lot card cannot show whether a good is wrapped.
- **Lineage stops one hop.** The inspector names the source lot and the batch dates (`processing-desk.tsx:371-380`); the field step is only available through a Manual provenance tool (`quotes.ts:616-618`).
- **No shelf-life board.** Aging is per line (`processing-desk.tsx:158-196`), not a board of finished lots sorted by days remaining with grade, quantity, packaging and expiry date.
- **No outlet acceptance view.** The sale panel shows a price and a lien, not which outlet accepts which product, grade or traceability state (`processing-desk.tsx:197-294`).
- **Capacity is kilograms, not runs.** The wizard caps quantity by remaining kg (`processing-plan.ts:543-620`); no `3 of 2 runs` bound or next-day slot is shown as a count.
- **Spoilage is announced in the inbox, not on the lot.** The Night notices exist (`value-added-processing.ts:1202-1225`) but the board has no once-only spoilage card with the loss amount.
- **No flower-workshop recap.** Nothing compares spoilage avoided with spoilage suffered across the season, and finished product ids are shown raw in list rows.

## Proposed UX

- **Flower workshop view** on the Processing desk, above the generic records: a three-part header - `Raw stems 3 lots · Finished 7 lots · Spoiling soon 2`.
- **Lines panel:** one card per line with its name, kind, `used 80 of 160 kg today`, condition, today's runs, and the next best action. A line at capacity says `2 of 2 runs today - next slot tomorrow`.
- **Batch builder:** a four-step wizard - Line -> Input lot (from a named list with grade, unit and days left) -> Quantity with a live `Expected 36 bouquets` readout and a cost breakdown - Review. The review restates `input consumed once`, capacity left today, labour, energy, output shelf-life date and an estimated sale band.
- **Shelf-life board:** finished lots as cards sorted by days remaining, each with product name, grade, quantity, unit, packaging state, expiry date and a word (`fresh`, `aging`, `expiring`), amber under three days. Unknown shelf life reads `shelf life not published`, never a green card.
- **Packaging control:** on a finished lot, a `Package` select with the cost and the sale-state change previewed (`unwrapped -> gift-wrapped, +$18, shelf unchanged`), and the receipt line.
- **Sales counter:** outlet rows with what each accepts (product, grade, traceability), standing, bunches available and the settled price; a spoiled or untraceable lot is disabled with its reason.
- **Lineage drawer:** a vertical chain `finished lot -> batch -> raw stem lot -> field/zone` with ids, dates and quantities at each step, plus a text list for narrow screens.
- **Spoilage card:** one per expired lot, `Lot LVA-14 expired; 60% value written down ($42 loss); dispose for $8`, with `Dispose` as the only action and a `never re-sold` line.
- **Empty state:** "No lines yet. A postharvest line grades stems; a processing line turns them into bouquets." with `Build a line` as the only primary.
- **Primary flow:** workshop -> lines -> batch -> shelf board -> package -> outlet -> lineage -> repeat.
- **Progressive disclosure:** the three-part header and the next batch stay visible; lines, batch builder, shelf board, counter and lineage are drawers.

## Data and server needs

- Project packaging state and cost on finished lots and batches (`value-added-processing.ts:581,942-1008`).
- Project the lineage chain (finished lot -> batch -> source lot -> field/zone) or expose `get_lot_provenance` as a curated readout (`quotes.ts:616-618`).
- Project per-line capacity, runs used and runs remaining, plus the next-day slot.
- Project outlet acceptance (product, grade, traceability, capacity left, standing) from the direct-channel catalog (`direct-channels.ts:42-110`).
- Surface `get_value_added_status` and `get_postharvest_status` as curated workshop readouts (`value-added-processing.ts:206-300`).
- Carry the Night expiry notices (`value-added-processing.ts:1202-1225`) onto the workshop board with a lot key and a disposal action.
- Keep `redactSeeds` unchanged.

## Accessibility

- Keyboard path: Workshop -> batch builder -> confirm, focus trapped and restored (`action-dialog.tsx:217`).
- No colour-only expiry: days remaining, a date and a word.
- Units always: `40 bouquets`, `6 days`, `6.40 each`, `200 stems` only when the engine publishes stems.
- The lineage drawer has a text list; the shelf-life board has a table toggle.
- Reduced motion stops count-ups; final values appear.
- 8th-grade copy; "yield ratio", "traceability", "haircut" and "lineage" are explained on first use.
- At 360 px the lines, batch builder and shelf board stack with no horizontal overflow; batch, package and sell controls keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** raw goods can be sold or transformed; a finished good can spoil; a batch consumes its input.
- **Likely misconception:** that processing is free money. The correction is the cost breakdown and shelf-life clock shown before the batch.
- **First success:** one raw lot turned into a finished lot that sells.
- **Teaching order:** raw stems and grading, then one line, then one batch, then shelf life and packaging, then premium outlets, then lineage.
- **Safe practice:** practice mode; a batch is previewed with its inputs and output; a sale is inspectable.

## Usability risks

- **The input lot is consumed twice** - prevention: the preview shows one-time consumption and the lot decreases once; recovery: the invariant notice and the ledger.
- **Shelf life is forgotten** - prevention: days remaining on every card, amber under three; recovery: sell, package or dispose.
- **A spoiled lot is re-sold** - prevention: the outlet rejects it with a reason; recovery: disposal with a loss line.
- **An estimated price is trusted as settled** - prevention: estimate versus settled markers; recovery: the receipt.
- **A line row is disabled with no reason** - prevention: a line at capacity or in poor condition says `2 of 2 runs today` or `needs repair`; recovery: the next-day slot or the repair action.
- **An unknown shelf life reads as fresh** - prevention: `shelf life not published`, never a green card; recovery: the sample or audit action records it.

## Emotional experience and pacing

- **Before:** creative anticipation - what can I make from these stems?
- **During:** focused craft with a small clock ticking in the background.
- **After:** pride in a finished product; urgency when shelf life runs.
- **Peak and ending:** the peak is the first premium sale of the player's own product; the ending is the recap of what spoiled and what sold. Remove busywork: every batch should visibly add value or teach why it did not.

## Juice and feedback moments

- **Batch mints** (level 2): the finished lot card slides in with its id and shelf-life date; reduced motion: static card; sound: a soft machine hum, opt-in.
- **Packaging applied** (level 2): the lot's wrapper tag changes and the sale state upgrades; reduced motion: static tag; sound: a paper rustle, opt-in.
- **Premium sale settles** (level 3, milestone): the ticket lines settle and the outlet standing nudges; reduced motion: final ticket; sound: a warm register tone, opt-in.
- **Spoilage event** (level 2): the lot card goes amber, then grey with the loss amount; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Do students need a visual bouquet to feel the craft, or does a lot card with a good name carry it?
- Is packaging best taught as a state upgrade or as a separate product?
- How much spoilage is instructive before it feels punishing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A raw lot is consumed exactly once by a batch, and the preview says so.
- [ ] A finished lot is minted with a unique id, a positive quantity and a shelf-life date.
- [ ] Every finished lot shows days remaining and an expiry date, and packaging changes its state.
- [ ] Spoilage happens once per lot with a notice and a loss line, and a spoiled lot cannot be re-sold.
- [ ] Sale outlets reject spoiled or untraceable goods with a reason and never accept a typed price.
- [ ] The lineage drawer reaches a raw stem lot from any finished lot.
- [ ] Line capacity, cost and condition are visible before a batch starts.
- [ ] No raw tool name, JSON or id appears on the lines panel, batch builder or sales counter; lots and lines are picked from named rows.
- [ ] A disabled line or outlet carries its reason in visible text, and an unknown shelf life is labelled, not shown as fresh.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the spoilage rule: an expired lot is haircut once, never re-sold, and leaves one loss line.

## Core dependencies (out of scope)

- Product ids for bouquet, wreath and dried stems, the stem-to-bunch yield ratio, packaging state and shelf-life rules are catalog/engine truth (`value-added-processing.ts:158-208,295-300`); the UI shows an honest gap if a product does not exist.
- Line capacities, labour and energy rates and spoilage shares are engine models.
- Traceability gates and finished-good sale blocks are engine authority.
- If the engine has no flower NAV bucket, the desk shows the combined bucket with a note rather than a made-up split.
