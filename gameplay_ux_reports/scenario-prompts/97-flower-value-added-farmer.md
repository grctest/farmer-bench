# Flower value-added farmer (bouquets, wreaths, dried stems) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/97-flower-value-added-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - bouquet, wreath and dried-flower processing lines exist with batch capacity, labour and energy charges, a packaging flag with bonus shelf life, a one-time spoilage haircut, flower lineage and paid disposal, but there is no Workshop desk, lines panel, batch builder, shelf-life board, sales counter or lineage drawer, and the `valueAdded` desk slice is typed `unknown` and read by no client module.

## What the prompt asks for

- See the workshop state: raw and finished lots, line ids and capacity, shelf life remaining, spoilage, prices and the next enabling step.
- Secure raw stems: harvest and process a stem lot with a grade, a unit, provenance and one-time consumption.
- Build postharvest and processing lines deliberately, with validation, capital, NAV presence, unique ids and daily capacity.
- Batch with intent: bouquet, wreath or dried output with a yield ratio, integer quantities, labour and energy, per-line per-day capacity and a bounded batch count.
- Package and manage shelf life: a dated clock, a one-time expiry haircut, and packaging that changes state rather than being a label.
- Sell finished goods through outlets that reject spoiled or untraceable goods and ignore a typed price.
- Keep lineage and spoilage honest: lineage to the raw stem lot, spoilage observable once, never re-sold or haircut twice.
- Repeat profitably through a second batch and sale cycle across a year boundary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Workshop state: lines, capacity, shelf life, prices | partial | partial | partial | `get_value_added_status` returns lines and batches with shelf-life remaining, spoilage share and packaging cost (`src/farmbench/tools/registry/value-added-processing.ts:170-200`, `src/farmbench/engine/value-added-processing.ts:180-200`); the processing desk is a generic record browser (`src/_astro/src/components/game/processing-desk.tsx:14-16`); `DeskViews.valueAdded` is `unknown` (`src/_elysia/app/src/protocol.ts:949`) and unread |
| Secure raw stems with grade, unit and provenance | partial | partial | partial | Flower harvest mints `FL-<order>` bunches (`src/farmbench/engine/crop-completion.ts:1535`); provenance includes flower lineage (`src/farmbench/tools/registry/quotes.ts:616-670`); processing accepts ornamental bunch lots (`src/farmbench/tools/registry/value-added-processing.ts:60-80`) |
| Build lines with capital, NAV and capacity | partial | partial | partial | `build_processing_line` (`src/farmbench/tools/registry/value-added-processing.ts:89-108`); bouquet, wreath and dried profiles with capital, kg/day capacity, yield ratio and shelf life (`src/farmbench/engine/value-added-processing.ts:158-196`); no lines panel |
| Batch with yield, labour, energy, capacity | partial | partial | partial | `process_value_added_batch` (`src/farmbench/tools/registry/value-added-processing.ts:111-160`); capacity, cost and shelf-life settlement (`src/farmbench/engine/value-added-processing.ts:729-930`); the batch wizard reads generic records (`src/_astro/src/components/game/processing-batch-wizard.tsx:25-113`) with a shelf/capacity scan (`src/_astro/src/game/processing-plan.ts:44-151`) |
| Package and manage shelf life | partial | partial | partial | `packaged` flag adds shelf-life days and a cost (`src/farmbench/engine/value-added-processing.ts:904-908`); one-time expiry haircut (`:1022-1134`); packaging is a checkbox on the batch tool, not a lot state the player can see |
| Sell finished goods; reject spoiled or untraceable; no typed price | partial | partial | partial | `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:465`); traceability gate through chain audit; no flower-product sales counter and no visible outlet acceptance rules |
| Lineage and spoilage honest | partial | partial | partial | Finished-good flower lineage in the provenance readout (`src/farmbench/tools/registry/quotes.ts:640-668`); a spoiled batch cannot be processed again (`src/farmbench/engine/value-added-processing.ts:542`); disposal requires a spoiled batch (`:1157`); no lineage drawer, spoilage only in alerts (`src/farmbench/engine/observe-alerts.ts:2247-2249`) |
| Repeat profitably across a year boundary | partial | partial | partial | Generic season recap (`src/_astro/src/components/game/season-recap.tsx`); no flower-product spoilage-versus-sale recap |
| Warnings: expiring lot, over capacity, missing traceability, poor line condition | partial | partial | partial | Finished-good expiry alert (`src/farmbench/engine/observe-alerts.ts:2247-2249`); capacity and packaging readouts in `get_value_added_status`; no consolidated workshop warning card |
| Keyboard path, units, no colour-only expiry, reduced motion, plain copy | partial | partial | no | Generic focus-trapped dialog (`src/_astro/src/components/game/action-dialog.tsx:52`); no yield-ratio, traceability, haircut or lineage glossary entries (`src/_astro/src/game/glossary.ts:12-480`) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- No Workshop desk: lines, batches, shelf life and spoilage live behind the generic processing desk and Manual tools.
- `DeskViews.valueAdded` is an untyped `unknown` slice (`src/_elysia/app/src/protocol.ts:949`), and no component reads it, so the engine's workshop status never reaches a player surface.
- No lines panel: line id, kind, capacity per day, condition and today's batches run are not shown together.
- No batch builder preview: input lot, expected output, yield ratio, labour, energy, capacity left and output shelf life are not assembled before commit.
- Packaging is a boolean argument on `process_value_added_batch`, not a lot state with a visible wrapper tag or sale-state upgrade.
- No shelf-life board: finished lots are not sorted by days remaining, and amber-under-three-days is not implemented.
- No lineage drawer: the chain finished lot -> batch -> raw stem lot -> field is only a tool payload (`src/farmbench/tools/registry/quotes.ts:640-668`).
- Spoilage is delivered as a Night notice and an alert, not a visible lot-card transition with the loss amount; no flower glossary terms exist.

## Proposed UX

- **Workshop desk** as one tab in the Farm Office family: a lines rail on the left, a work area in the middle, and a shelf-life board as a collapsible right column.
- **Lines panel:** one card per line with `Bouquet L-01 - 160 kg/day - 40 of 160 used - condition 86%`, a status dot with a word, and a `Build line` secondary.
- **Batch builder:** pick the input lot from a list (never typed), choose the product (`Bouquet`, `Wreath`, `Dried stems`), enter a quantity with its unit, and read a live preview: `200 stems -> 40 bouquets`, `Shelf life 6 days`, `Labour $34, energy $6`, `Capacity left today: 2 runs`, and an estimated sale band labeled as an estimate.
- **Shelf-life board:** finished lots as cards sorted by days remaining, each with grade, quantity, unit, packaging state (`Wrapped` / `Unwrapped`), an expiry date and a word (`fresh`, `aging`, `expiring`); amber under three days with `Sell`, `Package` and `Dispose` inline.
- **Sales counter:** outlet rows with what each accepts (product, grade, traceability), standing, quantity and the settled price; a spoiled or untraceable lot is disabled with `Needs a chain audit` and a link.
- **Lineage drawer:** a vertical chain `Bouquet lot VA-14 -> Batch 14 -> FL-2201 (raw stems) -> Field F-2 -> Harvested 12 Jun` with ids and dates, plus a text list for screen readers.
- **Empty state:** "No lines yet. A postharvest line grades stems; a processing line turns them into bouquets." with `Build a line`.
- **Primary flow:** open Workshop -> read the lines panel -> build or select a line -> open Batch -> pick a raw stem lot -> read the preview and shelf life -> confirm -> see the finished lot card slide into the shelf-life board -> package it -> sell it at the counter -> open Lineage -> repeat after the year boundary.

## Data and server needs

- Type the `valueAdded` desk slice (`src/_elysia/app/src/protocol.ts:949`) with lines (id, kind, capacity, used today, condition), batches (id, output lot, product, quantity, unit, shelf-life remaining, expiry date, packaging state, spoilage share) and today's capacity.
- A lineage chain from the finished lot to the raw stem lot and field, from `get_lot_provenance` (`src/farmbench/tools/registry/quotes.ts:616-670`).
- Outlet acceptance rules per flower product (product, grade, traceability) and a settled price band; never accept a caller price (`src/farmbench/engine/value-added-processing.ts:442`).
- A packaging action that changes lot state and shelf life as a first-class operation, not only a batch argument (`:904-908`).
- Spoilage events with loss amount and a once-only flag on the lot, from the Night haircut (`:1022-1134`).
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69-91`).

## Accessibility

- Keyboard path: Workshop desk -> batch builder -> input lot -> product -> quantity -> Review -> Confirm, with focus trapped and restored (`useFocusTrap`, `src/_astro/src/components/game/action-dialog.tsx:52`).
- No colour-only expiry: days remaining, a date and a word (`fresh`, `aging`, `expiring`).
- Units always: `40 bouquets`, `6 days`, `6.40 each`, `200 stems`, `160 kg/day`.
- The lineage drawer has a text list; the shelf-life board has a table toggle.
- Reduced motion stops card slides and count-ups; final values appear.
- 8th-grade copy; glossary entries for yield ratio, traceability, haircut and lineage on first use.

## Player mental model and learnability

- **Prerequisites:** raw goods can be sold or transformed; a finished good can spoil; a batch consumes its input.
- **Likely misconception:** that processing is free money. The correction is the cost breakdown and the shelf-life clock shown before the batch.
- **First success:** one raw lot turned into a finished lot that sells.
- **Teaching order:** raw stems and grading, then one line, then one batch, then shelf life and packaging, then premium outlets, then lineage.
- **Safe practice:** practice mode; a batch is previewed with its inputs and output; a sale is inspectable.

## Usability risks

- **The input lot is consumed twice** - prevention: the batch preview shows the one-time consumption and the lot decreases once; recovery: the invariant notice and the ledger.
- **Shelf life is forgotten** - prevention: days remaining on every card, amber under three; recovery: sell, package or dispose.
- **A spoiled lot is re-sold** - prevention: the outlet rejects it with a reason; recovery: disposal with a loss line.
- **An estimated price is trusted as settled** - prevention: estimate versus settled markers; recovery: the receipt.

## Emotional experience and pacing

- **Before:** creative anticipation - what can I make from these stems?
- **During:** focused craft, with a small clock ticking in the background.
- **After:** pride in a finished product; urgency when shelf life runs.
- **Peak and ending:** the peak is the first premium sale of your own product; the ending is the recap of what spoiled and what sold. Remove the busywork feeling: every batch visibly adds value or teaches why it did not.

## Juice and feedback moments

- **Batch mints** (level 2): the finished lot card slides in with its id and shelf-life date; reduced motion: static card; sound: a soft machine hum, opt-in.
- **Packaging applied** (level 2): the lot's wrapper tag changes and the sale state upgrades; reduced motion: static tag; sound: a paper rustle, opt-in.
- **Premium sale settles** (level 3): the ticket lines settle and the outlet standing nudges; reduced motion: final ticket; sound: a warm register tone, opt-in.
- **Spoilage event** (level 2): the lot card goes amber and then gray with the loss amount; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Do students need a visual "bouquet" to feel the craft, or does a lot card with a good name carry it?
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
- [ ] Each stage (orientation, raw supply, lines, batching, shelf life, sales, lineage) has a player-facing surface with an enabling action.

## Core dependencies (out of scope)

- Product ids for bouquet, wreath and dried stems, the stem-to-bunch yield ratio, packaging state and shelf-life rules are catalog/engine truth; the UI shows an honest gap if a product does not exist.
- Line capacities, labour and energy rates and spoilage shares are engine models.
- Traceability gates and finished-good sale blocks are engine authority.
- If the engine has no flower NAV bucket, the desk shows the combined bucket with a note rather than a made-up split.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain; workspace tabs; ~75 code sentences.
- **Still open:**
  - No Workshop desk: lines, batches, shelf life and spoilage live behind the generic processing desk and Manual tools.
  - `DeskViews.valueAdded` is an untyped `unknown` slice (`src/_elysia/app/src/protocol.ts:949`), and no component reads it, so the engine's workshop status never reaches a player surface.
  - No lines panel: line id, kind, capacity per day, condition and today's batches run are not shown together.
  - No batch builder preview: input lot, expected output, yield ratio, labour, energy, capacity left and output shelf life are not assembled before commit.
  - Packaging is a boolean argument on `process_value_added_batch`, not a lot state with a visible wrapper tag or sale-state upgrade.
  - No shelf-life board: finished lots are not sorted by days remaining, and amber-under-three-days is not implemented.
  - No lineage drawer: the chain finished lot -> batch -> raw stem lot -> field is only a tool payload (`src/farmbench/tools/registry/quotes.ts:640-668`).
  - Spoilage is delivered as a Night notice and an alert, not a visible lot-card transition with the loss amount; no flower glossary terms exist.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
