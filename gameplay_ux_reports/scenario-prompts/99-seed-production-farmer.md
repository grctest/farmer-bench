# Seed-production farmer (seed SKUs as the product) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/99-seed-production-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Seed board and Seed ticket now render on the Crop desk with SKU, purity, isolation, refuge, licence, saved-seed and signed-contract values, but the purity grade, the downgrade-versus-blocked consequence, the settled line-item waterfall and a dedicated Seed sub-tab or relicense drawer are still absent, so the prompt's central promise that a breach has a named consequence is unmet.

## What the prompt asks for

- Keep seed identity: an approved seed SKU follows the crop from planting to lot, distinct from a commercial grain crop.
- Meet purity gates: isolation distance and refuge respected, with a breach that downgrades or blocks the lot.
- Never replant saved trait seed: the fine posts once and the planting is refused.
- Relicense legitimately: restore a purchase at the engine quote, ignoring caller prices.
- Settle as seed: revenue goes through the specialty path with a seed ticket, not a grain default.
- Repeat a seed year with the invariants intact.
- Guided Farm: a Seed desk with Seed lot board, Purity card, Saved-seed alert, Relicense drawer, Seed ticket, suggestion cards ("Isolation buffer short on Field 2 - 180 m of 200 m"), journal and inbox.
- Manual: relicense seed, file specialty document and record isolation, with lot and field pickers.
- AI cockpit: a seed view of calls and deltas - SKU gate, isolation, refuge, fines, relicensing, settlement, rejected calls with codes.
- Accessibility: keyboard path, no colour-only purity, units everywhere, table mode, reduced motion, and 8th-grade copy explaining SKU, isolation, refuge, purity, relicense and trait on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seed lot board: SKU badge, purity, isolation metres, refuge %, licence, quantity, value | partial | partial | partial | `SeedProductionCard` rows (`seed-production-card.tsx:66-127`) from `SeedDeskView` (`protocol.ts:3747-3755`; `observation.ts:2614-2706`); it is a Crop-desk section, not a Seed desk (`crop-desk.tsx:1006-1010`; `office-dialog.tsx:252-282`) |
| SKU gate decides whether the planting is a seed crop | partial | partial | partial | SKU badge with `not approved` (`seed-production-card.tsx:80-92`) and `skuApproved` (`observation.ts:2644-2652`); Plant now offers `seedLotId` but no SKU field (`action-catalog.ts:89-103`); engine refusal (`registry-work-order-planting.ts:1255-1276,2044-2065`) |
| Isolation evidence with required versus measured | partial | partial | partial | Row shows `180 m of 200 m - short` (`seed-production-card.tsx:103-109`) and a File button prefilled with `fieldId` (`163-172`); `record_isolation` exists (`markets-specialty.ts:698-765`) |
| Refuge required versus planted | partial | no | no | Row shows acreage and `20% required` (`seed-production-card.tsx:110-116`) from `REFUGE_REQUIRED_PCT` (`specialty-contracts.ts:410`); no refuge tool, only `sample_lot` records it (`markets-specialty.ts:625`) |
| Saved-seed alert: lot, trait, fine, refused planting, relicense path | partial | partial | partial | Alert block with fine and Relicense button (`seed-production-card.tsx:134-161`); refusal (`registry-work-order-planting.ts:1102-1120`); relicense (`inputs.ts:516-602`) |
| Relicense drawer with the engine quote and an ignored price field | partial | partial | partial | Button shows the fine (`seed-production-card.tsx:150-158`); no drawer and no quote preview because `inputs` is not a dry-run domain (`input-schema-fallbacks.ts:334-352`); ignored keys appear only after submit (`outcome-banner.tsx:384-393`) |
| Breach consequence: downgraded versus blocked | no | no | no | Card says `Consequence: Not published` (`seed-production-card.tsx:128-133`); reason (`observation.ts:2778-2782`); the engine already owns a downgrade (`contaminationDowngrade`, `specialty-contracts.ts:220-226`), a $0.40/bu failed-lot discount (`330-348`) and a locked premium-vs-discount settlement (`358-378`), plus a planting block (`plantingBlocked`, `382-385`), but none is surfaced beside the lot |
| Seed ticket: contract, window, committed, unit, premium, shortfall, settled lots, path | partial | partial | partial | Ticket block (`seed-production-card.tsx:188-230`) from `SeedTicketView` (`protocol.ts:3723-3739`; `observation.ts:2708-2749`); path label exists only on settle results (`settlement-preview.ts:400-409`; `action-dialog.tsx:295-318`) |
| Seed ticket: purity grade, base price, fees, net, estimate versus settled markers | no | partial | partial | Waterfall and grade are unpublished (`observation.ts:2767-2777`); only an `estimate` badge (`seed-production-card.tsx:199`); generic waterfall for any tool (`settlement-preview.ts:292-340`) |
| Warnings and suggestion cards (isolation, refuge, saved seed, unlicensed, downgraded) | partial | partial | partial | Saved-seed and isolation suggestions only (`suggestions.ts:348-375`); breach banner (`seed-production-card.tsx:128-133`) |
| Empty state: "No seed lots yet. Plant an approved seed SKU..." | yes | n/a | n/a | Exact copy (`seed-production-card.tsx:36-45`) |
| Repeat a seed year with invariants intact | no | no | no | `SeedDeskView` has no year-scoped state (`protocol.ts:3747-3755`); only the ticket's delivery year (`3723-3739`) |
| Accessibility: keyboard, words not colour, units, table mode, reduced motion, glossary | partial | partial | partial | Native buttons and dialog focus trap (`action-dialog.tsx:21,99-100`); words `met`/`short` (`seed-production-card.tsx:108,115`); six seed glossary terms (`glossary.ts:675-718`); no table mode |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No Seed desk or sub-tab: the board is one section of the Crop desk (`crop-desk.tsx:1006-1010`), the desk registry has no seed entry (`office-dialog.tsx:252-282`), and the slice is only `DeskViews.seed` (`protocol.ts:2256`).
- The purity grade is not published (`observation.ts:2773-2777`), and the settled waterfall (base, premium lines, fees, net) is not published either (`2767-2772`), so the ticket stays an estimate (`seed-production-card.tsx:199`).
- The downgrade-versus-blocked consequence is not published (`observation.ts:2778-2782`) even though the engine already prices it (`specialty-contracts.ts:220-226,330-348,358-378`); the banner names the failed gate but not the consequence (`seed-production-card.tsx:128-133`).
- Ticket `status` is projected (`protocol.ts:3726`; `observation.ts:2726`) but never rendered, and cancelled contracts are not filtered - the filter is programme id only (`observation.ts:2713-2717`).
- Tickets are hidden when the farm holds no seed lot, because the desk returns undefined without lots (`observation.ts:2602-2605`) and the ticket block sits after the empty-state return (`seed-production-card.tsx:36-45,188`).
- `SeedDeskView.enablingTool` is computed (`observation.ts:2762-2766`) but never shown; the ticket instead prints the raw tool name `settle_specialty_contract` (`seed-production-card.tsx:223`), breaking the no-tool-name criterion.
- The ticket does not join to a lot's gate state: lots (`66-186`) and tickets (`188-230`) are separate blocks, so a premium appears without its purity conditions.
- The fines badge sums potential per-lot fines (`observation.ts:2761`; `seed-production-card.tsx:61-63`) with no "potential" label, so it reads like posted fines.
- The saved-seed copy says the fine "posts once at relicense" (`seed-production-card.tsx:136-139`), but a refused plant also posts (`registry-work-order-planting.ts:1102-1120`), relicense posts again (`inputs.ts:540-602`) and settling a saved lot posts too (`markets-specialty.ts:852-855`).
- Relicense has no drawer and no quote preview: the button shows the fine (`seed-production-card.tsx:150-158`); Review cannot preview a non-dry-run tool (`input-schema-fallbacks.ts:334-352`).
- Price inputs are `readOnly` in the schema (`input-schema-fallbacks.ts:784-800`) but render editable because `inputForArg` drops `readOnly` (`action-catalog.ts:1675-1766`); "Ignored" appears only after submit (`outcome-banner.tsx:384-393`).
- The lot picker is split: `seedLotId` comes from the board (`entity-options.ts:71-80`) but `record_isolation` reads `lotId` (`markets-specialty.ts:709`), which aliases inventory/source/grain lots (`entity-options.ts:120-122,143-156`).
- Contamination kind and share, germination, vigour and certified are projected (`protocol.ts:3690-3694`; `observation.ts:2653-2662`) but never rendered, and no refuge action exists on a refuge-short row (`seed-production-card.tsx:162-183`).
- `Sell lot` pre-fills only `lot_id` while the settle-specialty action expects `contract_id` and `lot_id` (`seed-production-card.tsx:174-182`; `action-catalog.ts:738-744`).
- The AI cockpit has no seed grouping: `relicense_seed` and `record_isolation` match no prefix (`decision-trace.ts:20-90`) and fall to `other` (`92-101`).
- Lots and tickets are silently capped at 40 (`observation.ts:235,2614,2717`).

## Proposed UX

- Add a **Seed** sub-tab under the Crop desk with a summary strip: lots, saved-seed holds, purity breaches, potential fines and the next enabling action from `SeedDeskView.enablingTool` (`observation.ts:2762-2766`).
- **Seed lot board** as a table by default: lot id, crop and variety, SKU badge, purity with a word, isolation measured/required in metres, refuge planted/required in acres and percent, licence chip, quantity, value, and exactly one enabling action per row.
- **Purity card** expanding a row: required/measured bars, a breach banner that names the failed gate and, once published, says "downgraded to X" or "blocked" with the cash effect; otherwise keep the `Not published` reason (`observation.ts:2778-2782`).
- **Saved-seed alert** with a single fine receipt (id and amount), the refused-planting explanation and a Relicense drawer, not a generic dialog.
- **Relicense drawer**: lot details, the engine quote (the published fine), a locked price field labelled "engine sets the price", and the receipt at the engine amount after posting.
- **Seed ticket panel** that joins programme to lots: contract, status chip (signed or cancelled), delivery window and slot, committed versus settled quantity, premium per unit over the grain bid, shortfall rate, settled lots, estimate/settled marker, and a plain-language path label such as "Specialty seed path" instead of a tool name.
- **Settle flow**: `Sell lot` pre-fills `contract_id` and `lot_id` and opens the settle-specialty preview, whose subtitle already carries the path label (`settlement-preview.ts:400-409`; `action-dialog.tsx:295-318`).
- **Plant preview**: before commit, show the SKU gate result, the approved SKU list when published (`observation.ts:2783-2787`) and the isolation block the field sits in.
- **Suggestions**: keep saved-seed and isolation (`suggestions.ts:348-375`) and add refuge short, ticket window closing and shortfall risk.
- **Journal and inbox**: a seed entry per attempt with cause, margin and next action, keeping the inputs on refusal.
- Keep one drawer open at a time with the board visible behind it, and keep the exact empty-state copy (`seed-production-card.tsx:41`).

## Data and server needs

- Keep the `seed` slice; when the engine publishes them, add `purityGrade` and `breachConsequence` to `SeedDeskView` (`protocol.ts:3747-3755`) and drop the matching `unpublished` rows (`observation.ts:2767-2797`).
- Render ticket `status` and filter or label cancelled contracts (`protocol.ts:3726`; `observation.ts:2713-2717`).
- Extend `SeedTicketView` with base, premium lines, fees and net once settlement publishes them (`protocol.ts:3723-3739`).
- Emit the seed slice when tickets exist without lots (`observation.ts:2602-2605`).
- Alias `lot_id`/`lotId` to the seed board ids, or give `record_isolation`, `relicense_seed` and `settle_specialty_contract` a `seedLotId` alias (`markets-specialty.ts:709`; `inputs.ts:516-602`; `entity-options.ts:143-156`).
- Expose `finePosted` or a receipt amount per lot so the card separates potential from posted (`observation.ts:2688,2761`).
- Add a seed domain to the decision trace (`decision-trace.ts:3-101`), and surface truncation counts when `MAX_DESK_ARRAY` clips (`observation.ts:235`).
- Keep `redactSeeds` in force (`observation.ts:203`); prices, quotes and lot values must survive redaction.

## Accessibility

- Keyboard path: map -> Crop desk -> Seed section -> row action -> ActionDialog -> confirm; the dialog traps focus and restores it (`action-dialog.tsx:21,99-100`).
- No colour-only state: badges carry text (`SKU ... · not approved`, `seed-production-card.tsx:88`) and gates say `met`/`short` (`108,115`).
- Units with tabular figures: m, ac, %, bu, $/bu and $ (`seed-production-card.tsx:108,115,216`); keep them in every new line.
- Missing: a table mode and a text summary for the board; it is a stack of divs (`73-185`).
- Glossary chips: the six seed terms exist (`glossary.ts:675-718`) but the card does not link them; only dialog hints get chips (`action-dialog.tsx:114-123`).
- Reduced motion: the card has no motion, so the level-2 gate moment is already static; no sound is used.

## Player mental model and learnability

- **Prerequisites:** seed is different from grain; some traits are licensed; a field can contaminate a neighbour; the premium is conditional.
- **Likely misconception:** a seed crop is just a grain crop with a better price. The card can reinforce it because the ticket premium is not connected to the lot's gate row (`seed-production-card.tsx:66-186,188-230`).
- **First success:** a lot with isolation and refuge met plus a ticket premium over the grain bid (`108,115,216`).
- **Teaching order:** SKU badge, then isolation, then refuge, then saved seed, then relicense, then the ticket - the card already reads in that order (`80-230`).
- **Safe practice:** no practice path; the only pre-sale inspection is the row and the `unpublished` reasons (`231-238`).

## Usability risks

- **The seed premium is assumed without the gates** - prevention: put the ticket beside the lot's gate state; recovery: the breach banner names the failed gate (`seed-production-card.tsx:128-133`).
- **A saved-seed fine posts twice** - prevention: one posting with a receipt id; recovery: the journal links the single fine line (planting `registry-work-order-planting.ts:1108`; relicense `inputs.ts:568`; settle `markets-specialty.ts:852-855`).
- **The relicense price is typed by the player and believed** - prevention: lock the field and show the engine quote; recovery: the Ignored row after submit (`outcome-banner.tsx:384-393`).
- **A cancelled ticket is read as live** - prevention: a status chip; recovery: the contract id in the ticket header (`seed-production-card.tsx:197`).
- **The fines badge is read as posted money** - prevention: label it potential; recovery: per-lot receipts (`61-63`).
- **A commercial grain lot is sold as seed** - prevention: the SKU badge on every lot (`80-92`); recovery: a path label on the ticket instead of a tool name (`223`).

## Emotional experience and pacing

- **Before:** pride in growing something another farmer will plant; the board now opens with lots and holds, so the inventory is visible.
- **During:** careful attention to margins and documentation; dense but honest rows, with `Not published` protecting trust (`seed-production-card.tsx:231-238`).
- **After:** no settled waterfall and no breach consequence, so the payoff is a premium estimate rather than a receipt.
- **Peak and ending:** the peak is the estimate badge and premium line (`199,216`); the ending - the second seed year - is absent.

## Juice and feedback moments

- **Purity gate met** (level 2): the row word flips to `met` with its margin (`seed-production-card.tsx:108,115`); reduced motion: unchanged; sound: none.
- **Saved-seed alert** (level 2): a destructive block with the fine and the Relicense button (`134-161`); reduced motion: n/a; sound: none.
- **Seed ticket settles** (level 3): belongs to the settle dialog's settlement ticket with the path label (`action-dialog.tsx:295-318`); reduced motion: final ticket; sound: none. The Seed ticket itself stays at level 2 because it is an estimate (`seed-production-card.tsx:199`).

## Open questions

- Is the Seed ticket a contract summary or a lot receipt? The view mixes contract fields with a settled-lot count (`protocol.ts:3723-3739`; `observation.ts:2747`).
- Should the premium be visible before the gates are met, or withheld until the lot passes?
- How should a fine be shown so potential, posted and receipted are unmistakable?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every lot shows its SKU approval state and purity state beside its value.
- [ ] Isolation and refuge show required versus actual with a breach consequence.
- [ ] A saved-seed refusal offers the relicense path and its engine quote.
- [ ] The relicense field marks any typed price as ignored.
- [ ] The seed ticket settles through the specialty path and says so in words.
- [ ] The ticket shows its status and the fine is shown as potential or posted, never both.

## Core dependencies (out of scope)

- Seed SKU approval, purity gates, isolation and refuge requirements are engine authority.
- Saved-seed trait rules and fine amounts are engine/catalog truth.
- Relicensing quotes are engine-derived; the UI never sets them.
- Specialty lot grading, the downgrade-versus-blocked outcome and settlement prices are engine truth.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; workspace tabs; ~75 code sentences.
- **Still open:**
  - No Seed desk or sub-tab: the board is one section of the Crop desk (`crop-desk.tsx:1006-1010`), the desk registry has no seed entry (`office-dialog.tsx:252-282`), and the slice is only `DeskViews.seed` (`protocol.ts:2256`).
  - The purity grade is not published (`observation.ts:2773-2777`), and the settled waterfall (base, premium lines, fees, net) is not published either (`2767-2772`), so the ticket stays an estimate (`seed-production-card.tsx:199`).
  - The downgrade-versus-blocked consequence is not published (`observation.ts:2778-2782`) even though the engine already prices it (`specialty-contracts.ts:220-226,330-348,358-378`); the banner names the failed gate but not the consequence (`seed-production-card.tsx:128-133`).
  - Ticket `status` is projected (`protocol.ts:3726`; `observation.ts:2726`) but never rendered, and cancelled contracts are not filtered - the filter is programme id only (`observation.ts:2713-2717`).
  - Tickets are hidden when the farm holds no seed lot, because the desk returns undefined without lots (`observation.ts:2602-2605`) and the ticket block sits after the empty-state return (`seed-production-card.tsx:36-45,188`).
  - `SeedDeskView.enablingTool` is computed (`observation.ts:2762-2766`) but never shown; the ticket instead prints the raw tool name `settle_specialty_contract` (`seed-production-card.tsx:223`), breaking the no-tool-name criterion.
  - The ticket does not join to a lot's gate state: lots (`66-186`) and tickets (`188-230`) are separate blocks, so a premium appears without its purity conditions.
  - The fines badge sums potential per-lot fines (`observation.ts:2761`; `seed-production-card.tsx:61-63`) with no "potential" label, so it reads like posted fines.
  - The saved-seed copy says the fine "posts once at relicense" (`seed-production-card.tsx:136-139`), but a refused plant also posts (`registry-work-order-planting.ts:1102-1120`), relicense posts again (`inputs.ts:540-602`) and settling a saved lot posts too (`markets-specialty.ts:852-855`). - likely addressed - verify
  - Relicense has no drawer and no quote preview: the button shows the fine (`seed-production-card.tsx:150-158`); Review cannot preview a non-dry-run tool (`input-schema-fallbacks.ts:334-352`).
  - Price inputs are `readOnly` in the schema (`input-schema-fallbacks.ts:784-800`) but render editable because `inputForArg` drops `readOnly` (`action-catalog.ts:1675-1766`); "Ignored" appears only after submit (`outcome-banner.tsx:384-393`).
  - The lot picker is split: `seedLotId` comes from the board (`entity-options.ts:71-80`) but `record_isolation` reads `lotId` (`markets-specialty.ts:709`), which aliases inventory/source/grain lots (`entity-options.ts:120-122,143-156`).
  - Contamination kind and share, germination, vigour and certified are projected (`protocol.ts:3690-3694`; `observation.ts:2653-2662`) but never rendered, and no refuge action exists on a refuge-short row (`seed-production-card.tsx:162-183`).
  - `Sell lot` pre-fills only `lot_id` while the settle-specialty action expects `contract_id` and `lot_id` (`seed-production-card.tsx:174-182`; `action-catalog.ts:738-744`).
  - The AI cockpit has no seed grouping: `relicense_seed` and `record_isolation` match no prefix (`decision-trace.ts:20-90`) and fall to `other` (`92-101`).
  - Lots and tickets are silently capped at 40 (`observation.ts:235,2614,2717`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
