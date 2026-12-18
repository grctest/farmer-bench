# Flower value-added farmer (bouquets, wreaths, dried stems) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/97-flower-value-added-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with one of the strongest current honest surfaces in the repo. The Processing desk renders line cards with capacity used and idle-capacity copy, an ageing clock with days to expiry, spoiled batches with salvage value, and a capacity planner whose caption reads "A plan, not a booking: the engine caps each batch at the line's remaining capacity" (`src/_astro/src/components/game/processing-desk.tsx:159-181,297-399,399-462`); unknown shelf life shows "shelf not published" (`:356`). What is missing for this prompt is the flower-specific framing: no bouquet/wreath/dried product cards, no packaging state control, no lineage drawer reaching a raw stem lot, and no sample/audit action. The generic value-added loop is legible; the maker's craft is not.

## What the prompt asks for

- See workshop state: raw/finished lots, line ids, capacity, shelf life, spoilage, prices and next step.
- Secure raw stems: harvest/process a stem lot with grade, unit, provenance and one-time consumption.
- Build lines deliberately with catalog validation, capital, NAV, unique ids and daily capacity.
- Batch with a yield ratio, integer quantities, labour/energy cost, per-line per-day capacity and a bounded batch count.
- Package and manage shelf life: dated life, one-time expiry haircut, packaging as a state change.
- Sell finished goods through outlets that reject spoiled or untraceable goods and ignore a typed price.
- Keep lineage and spoilage honest: finished good -> raw lot, observable spoilage, no double haircut or re-sale.
- Repeat a batch/sale cycle across a year boundary.
- Show a deal before commitment: input consumed, expected output, cost, capacity and output shelf life.
- End batch/package/sale in an in-dialog receipt with finished lot, quantity, unit, date and "Run another batch".
- Keep a disabled line or outlet's reason visible and label unknown shelf life rather than showing it fresh.

## Current UX support

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Workshop state: lots, lines, capacity, shelf, spoilage | partial | partial | no | Line cards with capacity and ageing (`processing-desk.tsx:297-399`); value-added desk projection (`src/_astro/src/game/desk-views.ts:45,81-84`) |
| Raw stem lot with grade, unit, provenance | partial | yes | no | Lot facts shelf life/output/line/batch (`processing-desk.tsx:111-116`); `get_lot_provenance` tool (`src/farmbench/tools/registry/quotes.ts:616-618`) is Manual-only |
| Build lines with capital, NAV, unique id, capacity | partial | partial | no | `build_postharvest_line`/`build_processing_line` registered (`src/farmbench/tools/registry/crop-animal-expansion.ts:76-78`, `value-added-processing.ts:89-91`); processing desk says "No packhouse lines installed - build a wash/pack, cooler or..." (`:488`) |
| Batch with yield, integers, cost, capacity bound | partial | yes | no | `process_value_added_batch` registered (`value-added-processing.ts:111-113`); `ProcessingBatchWizard` imported (`processing-desk.tsx:23`); capacity planner caption (`:462`) |
| Dated shelf life and one-time expiry haircut | partial | partial | no | `AgingClock` with days to expiry and kg at risk (`processing-desk.tsx:159-181`); spoilage notices in engine alerts (`src/farmbench/engine/observe-alerts.ts:2259-2260`) |
| Packaging as a state change | no | partial | no | `process_value_added_batch` fallback `packaged` exists (`input-schema-fallbacks.ts:240`); no packaging state control on a finished lot |
| Sell finished goods; spoiled/untraceable rejected | partial | yes | partial | Spoiled lot shows salvage value (`processing-desk.tsx:247-249`); specialty market tools gate on `process_value_added_batch` (`markets-specialty.ts:975`); typed price ignored is engine-side |
| Lineage drawer to raw stem lot | no | partial | no | `get_lot_provenance` exists as a tool (`quotes.ts:616-618`) but no lineage drawer in the client |
| Spoilage once, no double haircut | partial | yes | partial | Spoiled batches counted on line cards (`processing-desk.tsx:359-367`); engine owns the once-only pass (`src/farmbench/engine/value-added-processing.ts:328`) |
| Deal before commitment | partial | partial | no | Preview digest/hash (`action-dialog.tsx:516-546`); no consumed/output/capacity/shelf-life block; some tools cannot be previewed (`:427-428`) |
| In-dialog receipt with "Run another batch" | partial | partial | no | Generic receipt stage (`action-dialog.tsx:476-506`); no batch/expiry lines or repeat verb |
| Disabled line/outlet with visible reason | yes | partial | no | Line card says "Capacity used today - the next batch runs tomorrow", "No raw X lot", "shelf not published" (`processing-desk.tsx:329-356`) |
| Keyboard, table/list, 360 px | partial | partial | no | Focus trap (`action-dialog.tsx:166`); shelf board has no dedicated text table toggle in the current desk |

## Gaps

- **No flower product framing.** The desk is generic (wash/pack, cooler, cheese, canning, freezing; `processing-desk.tsx:27-30`); there are no bouquet, wreath or dried-stem cards, so the maker fantasy is absent.
- **No packaging control.** `packaged` exists as a schema fallback (`input-schema-fallbacks.ts:240`) but nothing on a finished lot changes its sale state through packaging.
- **No lineage drawer.** `get_lot_provenance` is a Manual tool (`quotes.ts:616-618`) with no client surface tracing finished good -> batch -> raw stem lot -> field.
- **No sample/audit action.** Traceability gates are engine-side (`markets-specialty.ts:975`); the client does not offer the enabling audit step beside a blocked sale.
- **Teaching gaps.** `glossary.ts` defines `bunch`/`vase-life` (`glossary.ts:856-861`) but not "yield ratio", "traceability", "haircut" or "lineage"; `hints.ts:6-51` and `tutorial.ts` have no batching branch.
- **Receipt/Escape limits.** Escape only raises a dirty-discard prompt and returns in the receipt stage (`action-dialog.tsx:262-271`).
- **Lot ids on surfaces.** Batch/lot ids are shown directly (`processing-desk.tsx:273` uses `lot?.lotId ?? batch?.outputLotId`), where named product/lot labels would better match the prompt's no-raw-id criterion.

## Proposed UX

- **One Workshop desk** as a tab in the desk family: Lines panel left, Batch builder centre, Shelf-life board right, Sales counter below, Lineage drawer opened from any lot. No new shell.
- **Lines panel:** keep the existing LineCard facts — kind, capacity/day, used today, condition, batches count and oldest expiry (`processing-desk.tsx:336-367`) — and add flower-specific line kinds when the catalog publishes them, plus a Build action when none exist (`:488`).
- **Batch builder:** input lot chosen from a named list, product choice, integer quantity with unit, live expected-output readout, labour/energy breakdown, output shelf-life date and the capacity-left figure; caption "A plan, not a booking" (`:462`) stays visible so the player knows the engine caps the batch.
- **Shelf-life board:** finished lots sorted by days remaining with grade, quantity, unit, packaging state, expiry date and word (`fresh`/`aging`/`expiring`), amber under three days; "shelf not published" when unknown (`:356`).
- **Sales counter and Lineage drawer:** outlet rows with accepted product/grade/traceability and settled price; a vertical chain finished lot -> batch -> raw stem lot -> field, reusing `get_lot_provenance` (`quotes.ts:616-618`) as the data source. Add a Sample/audit action beside any traceability-blocked sale.
- **Primary flow:** Workshop desk -> read lines/capacity -> Batch builder -> preview -> receipt -> package -> Shelf board -> Sales counter -> Lineage check. AI cockpit gets a workshop job view with spoilage events and codes.

## Data and server needs

- Project product names (bouquet/wreath/dried) and packaging state on finished lots; the current view exposes ids and kg-based facts (`processing-desk.tsx:111-116,237`).
- Publish the lineage chain via `get_lot_provenance` into a client-safe view, reusing the tool rather than reconstructing it.
- Publish sample/audit status and the traceability gate reason so the Sales counter can offer the enabling action instead of a bare refusal.
- Publish flower product ids and the stem-to-bunch yield ratio, or keep the honest "product not published" state; do not substitute a generic kg product.
- Surface spoilage once with a loss line from engine alerts (`observe-alerts.ts:2259-2260`, `value-added-processing.ts:328`); keep `redactSeeds`.
- Add glossary entries for yield ratio, traceability, haircut and lineage (`glossary.ts` lacks them; `bunch`/`vase-life` at `:856-861` can be reused).

## Accessibility

- Keyboard path: Workshop desk -> Batch builder -> preview -> receipt -> Lineage, focus trapped and restored (`action-dialog.tsx:166,282-284`), visible dismiss because Escape is gated (`:262-271`).
- No colour-only expiry: days remaining, a date and a word; the shelf board has a text list equivalent.
- Units with tabular figures: `40 bouquets`, `6 days`, `6.40 each`, `200 stems`; "shelf not published" and "market price not published" where absent.
- At 360 px Lines panel, Batch builder and Shelf-life board stack with no horizontal overflow, 44 px batch/package/sell controls, axe clean with the batch dialog open.

## Player mental model and learnability

- **Prerequisites:** raw goods can be sold or transformed; a finished good can spoil; a batch consumes its input.
- **Likely misconception:** processing is free money. Correction: the cost breakdown, capacity-left line and shelf-life date in the batch preview (`processing-desk.tsx:399-462`).
- **First success:** one raw lot turned into a finished lot that sells.
- **Teaching order:** raw stems and grading, one line, one batch, shelf life and packaging, premium outlets, lineage. Reuse glossary `bunch`/`vase-life` and add the missing terms.
- **Safe practice:** practice mode; a batch previewed with inputs and output; a sale inspectable.

## Usability risks

- **The input lot consumed twice** - prevention: preview states one-time consumption and the lot decreases once; recovery: invariant notice and ledger.
- **Shelf life forgotten** - prevention: days remaining on every card, amber under three (`processing-desk.tsx:159-181`); recovery: sell/package/dispose.
- **A spoiled lot re-sold** - prevention: outlet rejects with a reason and salvage value shown (`:247-249`); recovery: disposal with a loss line.
- **An estimated price trusted as settled** - prevention: estimate/settled markers; recovery: the receipt.
- **A line row disabled with no visible reason** - prevention: "2 of 2 runs today", "needs repair", "No raw X lot" already on the card (`:329-356`); recovery: next-day slot or repair.
- **Unknown shelf life read as fresh** - prevention: "shelf not published", never a green card (`:356`); recovery: sample/audit action.

## Emotional experience and pacing

- **Before:** creative anticipation - what can I make from these stems?
- **During:** focused craft with a small clock ticking in the background.
- **After:** pride in a finished product; urgency when shelf life runs.
- **Peak and ending:** first premium sale of your own product; the recap of what spoiled and what sold. Remove busywork: every batch visibly adds value or teaches why it did not.

## Juice and feedback moments

- **Batch mints** (level 2): finished lot card slides in with id and shelf-life date; reduced motion: static card; sound: soft machine hum, opt-in.
- **Packaging applied** (level 2): wrapper tag changes and sale state upgrades; reduced motion: static tag; sound: paper rustle, opt-in.
- **Premium sale settles** (level 3, milestone): ticket lines settle and outlet standing nudges; reduced motion: final ticket; sound: warm register tone, opt-in.
- **Spoilage event** (level 2): card goes amber then gray with loss amount; reduced motion: static card; sound: one low note, opt-in — never a celebration.

## Open questions

- Do students need a visual "bouquet" to feel the craft, or does a well-named lot card carry it?
- Is packaging best taught as a state upgrade or a separate product?
- How much spoilage is instructive before it feels punishing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A raw lot is consumed exactly once by a batch, and the preview says so.
- [ ] A finished lot is minted with a unique id, positive quantity and shelf-life date.
- [ ] Every finished lot shows days remaining and an expiry date, and packaging changes state.
- [ ] Spoilage happens once per lot with a notice and loss line and cannot be re-sold.
- [ ] Outlets reject spoiled/untraceable goods with a reason and never accept a typed price.
- [ ] A lineage drawer reaches a raw stem lot from any finished lot.
- [ ] Line capacity, cost and condition are visible before a batch starts (`processing-desk.tsx:329-367`).
- [ ] Lots and lines are picked from named rows rather than typed ids (`processing-desk.tsx:273` shows a raw id today).
- [ ] The batch preview shows input consumed, output, cost, capacity and shelf life, and the receipt repeats them.
- [ ] The desk is keyboard-complete with a visible dismiss, axe-clean, and free of horizontal overflow at 360 px.
- [ ] A test names the spoilage rule: an expired lot is haircut once, never re-sold, leaving one loss line.

## Core dependencies (out of scope)

- Bouquet/wreath/dried product ids, stem-to-bunch yield ratio, packaging state and shelf-life rules are catalog/engine truth; the desk shows an honest gap if a product does not exist.
- Line capacities, labour/energy rates and spoilage shares are engine models (`value-added-processing.ts:328`); the UI displays them.
- Traceability gates and finished-good sale blocks are engine authority (`markets-specialty.ts:975`); the UI shows the refusal and enabling step.
- If the engine has no flower NAV bucket, the desk shows the combined bucket with a note rather than a made-up split.
