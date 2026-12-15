# Seed-production farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/99-seed-production-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Seed production card already reads each lot's SKU identity, purity, isolation, refuge, licence and saved-seed state from the server, and offers relicense, isolation filing and specialty sale entry points, but there is no purity card with a breach consequence, no seed-ticket line items, no SKU-gate preview at planting, and the $500 relicense has no preview while its receipt path may be unreachable.

## What the prompt asks for

- A Seed desk with a Seed lot board: lot, crop and variety, SKU badge, purity state, isolation margin in metres, refuge %, licence chip, quantity and value.
- A Purity card showing isolation required versus measured and refuge required versus planted, with a breach banner naming the failed gate and whether the lot is downgraded or blocked.
- A Saved-seed alert: the lot, the trait, the fine amount, the refused planting, and the relicense alternative.
- A Relicense drawer: lot details, the engine quote, and a price field that echoes any typed value as ignored.
- A Seed ticket: lot, quantity, purity grade, base price, premium or discount by line, fees, net, with estimate and settled markers.
- A plant preview showing the SKU gate result, isolation and refuge margins and fine risk before it commits.
- Selling a lot through the specialty path, with the ticket saying which path settled it.
- Warnings for isolation short, refuge short, saved seed with a protected trait, an unlicensed lot, and a downgraded lot; an unavailable purity test is pending, never guessed.
- Manual forms for relicense seed, file a specialty document and record isolation, with lot and field pickers.
- An AI cockpit seed view of calls and deltas: SKU gate state, isolation, refuge, fines, relicensing, lot settlement, rejected calls with codes.
- Keyboard path map -> Seed desk -> lot -> action -> dialog -> confirm, no colour-only purity, units everywhere, a table mode, reduced motion, 8th-grade copy with seed terms explained, 360 px stacking, and axe-clean with visible-label control names.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seed lot board with SKU badge, purity, isolation, refuge, licence, quantity and value | yes | partial | no | `SeedProductionCard` rows read the projection (`seed-production-card.tsx:66-187`), fed by `seedDeskView` (`observation.ts:2645-2738`) and typed in `protocol.ts:4025-4068`; there is no Seed desk, only a card inside the Crops desk (`crop-desk.tsx:1007`) |
| Purity card with required versus actual and a breach consequence | partial | partial | no | Gates are inline text on the lot row (`seed-production-card.tsx:101-127`); the breach line says the consequence is Not published (`:128-133`) and the server lists that as unpublished (`observation.ts:2809-2813`) |
| Saved-seed alert with lot, trait, fine, refusal and relicense path | partial | partial | no | The in-row block names saved trait seed, the fine and the receipt requirement (`seed-production-card.tsx:134-161`); it does not show the refused planting or offer the certified-seed alternative |
| Relicense drawer with engine quote and typed price ignored | partial | partial | no | The button opens the generic form prefilled with the lot (`seed-production-card.tsx:150-158`); `relicense_seed` takes only a lot id and posts the engine fine (`inputs.ts:516-604`); there is no price field and no preview because the `inputs` domain is not dry-runnable (`registry.ts:234-246`) |
| Seed ticket with base, premium/discount lines, fees, net, estimate/settled markers | partial | partial | no | The card shows programme, an estimate badge, delivery window, committed quantity, premium per unit, shortfall rate and settled lot count (`seed-production-card.tsx:188-230`); base, fees and net are listed as unpublished (`observation.ts:2798-2803`) |
| Plant preview with SKU gate, isolation and refuge margins and fine risk | no | partial | no | `seedLotId` is an optional "More options" field on plant (`action-fields.ts:316-318`); the SKU gate is enforced inside `plant_field` after commit (`registry-work-order-planting.ts:1257-1275`) and the lot eligibility check refuses saved seed (`:1115-1150`) |
| Saved-seed planting refused with the relicense alternative | partial | partial | no | The engine returns `SEED_LICENSE_REQUIRED` with `relicense_seed` (`varieties.ts:334-358`) and the copy explains it (`language.ts:177-180`); no pre-plant check or inline relicense action exists |
| Sell the lot through the specialty path and say so | partial | partial | partial | `settle-specialty` is a guided action (`action-catalog.ts:774-782`); the path label exists but only appears in the receipt subtitle (`settlement-preview.ts:404-407`), not on the lot or ticket |
| Warnings: isolation short, refuge short, saved seed, unlicensed, downgraded | partial | no | no | Suggestions fire for saved seed and short isolation (`suggestions.ts:349-379`); the card's breach line covers the lot; no refuge, licence or downgrade warning |
| Pending purity test shown as pending with the last result and date | no | no | no | The card prints `Not published` (`seed-production-card.tsx:102`); the projection already carries `sampledYearIndex` and `sampledDay` (`observation.ts:2731-2736`, `protocol.ts:4061-4062`) but the card ignores them |
| AI seed job view with deltas and rejected codes | no | no | partial | The decision trace has no seed domain; `sample_lot` is filed under pest (`decision-trace.ts:64`) and settlement under market (`:77`), with rejected codes explained but no state deltas |
| Empty state teaching the first seed crop | yes | no | no | "No seed lots yet. Plant an approved seed SKU to start a seed crop." (`seed-production-card.tsx:36-45`) |
| Keyboard path, focus return, units, 360 px, axe | partial | partial | partial | The action dialog traps and restores focus (`action-dialog.tsx:137`); units m/ac/%/$ appear on the row (`seed-production-card.tsx:104-118`); repeated per-lot buttons lack the lot in their accessible name (`:150-182`) |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists.

## Gaps

- **The Seed desk is a card.** The board lives at the bottom of the Crops desk (`crop-desk.tsx:1007`) behind the office Crops tab (`office-dialog.tsx:72-73`); there is no map or desk entry, and the purity, saved-seed and ticket content share one long section.
- **The purity card is missing.** Isolation, refuge and off-type are plain text spans (`seed-production-card.tsx:101-127`); the failed-gate list is not a banner, the required values are not paired with a visual margin, and the consequence is honestly unavailable (`observation.ts:2809-2813`).
- **Published purity data is hidden.** The projection carries germination, vigor, certified status, contamination kind and share, off-type percent and the sample date (`protocol.ts:4037-4062`), but the card shows only the purity number and cleanout hours (`seed-production-card.tsx:101-127`).
- **The seed ticket is a stub.** It has no base price, no discount line, no fees and no net, always shows an `estimate` badge even when the contract status is settled, and never shows the contract status at all (`seed-production-card.tsx:188-230`, `protocol.ts:4070-4092`).
- **Relicense cannot be previewed.** The fine is $500 (`specialty-contracts.ts:379`) and irreversible, yet `relicense_seed` has no dry run because `inputs` is absent from `DRY_RUN_DOMAINS` (`registry.ts:234-246`), so the dialog falls back to "This cannot be previewed" (`action-dialog.tsx:467-472`).
- **The relicense receipt can be unreachable.** The tool refuses without a `seed_receipt:<lotId>` marker (`inputs.ts:540-551`), and nothing in this tree writes that marker (only tests do); the card says a receipt is required but not where it comes from (`seed-production-card.tsx:140-144`).
- **A saved-seed fine can post twice.** Settlement of a saved lot posts the $500 fine (`markets-specialty.ts:840-873`) while the card promises it "posts once at relicense" (`seed-production-card.tsx:134-139`), and relicense posts it again (`inputs.ts:553-581`); no surface shows which posting already happened.
- **Planting can skip the seed identity.** Because `seedLotId` is optional, a player can plant without choosing a lot; the SKU gate then runs against the default seed product inside the tool (`registry-work-order-planting.ts:1257-1275`) and any refusal arrives after commit.
- **The seed-lot picker carries no identity.** Options are `productId (lotId)` only (`entity-options.ts:331-338`), so the SKU, purity and saved-seed state that matter for the choice are invisible where the choice is made.
- **Isolation filing is a bare form.** The button prefills the field (`seed-production-card.tsx:163-173`) but the distance and neighbouring crop are typed, and the engine's required distance (`IP_ISOLATION_REQUIRED_M = 50`, `specialty-contracts.ts:303`) is never shown before entry.
- **Purity has no pending state.** A missing test prints `Not published` instead of "pending - last result 98.2% on day 140", even though the sample date is available (`observation.ts:2731-2736`).
- **The AI cockpit has no seed view.** Seed calls scatter across pest and market domains (`decision-trace.ts:64`, `:77`) with no lot state, gate state or fine delta.

## Proposed UX

- **Promote the card to a Seed section of the Crops desk, opened when the first seed lot exists.** The section has three blocks in one column: the lot board, the selected lot's purity card, and the seed ticket. No new panel is added to the desk.
- **Lot board:** one compact row per lot - crop and variety, `SKU seed-corn · approved` or `No SKU`, `Isolation 210/200 m · met`, `Refuge 22/20% · met`, `Licence: licensed` or `Saved`, quantity and value. Each gate is an icon plus a word plus its number; expanding shows the rest.
- **Purity card for the selected lot:** isolation required versus measured with a margin bar and "met/short by N m", refuge required versus planted in acres and percent, off-type measured versus the 2% tolerance, cleanout hours, germination, vigor, certified state, contamination, and `Sampled day 140 · last result 98.2%` or `Pending - no test yet`.
- **Breach banner:** "Isolation short: 180 m of 200 m. The settlement grades this lot." When the engine publishes downgrade versus block, name it; until then say the settlement decides and offer the two remedies (file evidence, move the block).
- **Saved-seed alert:** "Saved trait seed - planting is refused." One fine state: `Engine fine $500.00 · posts once`, with the existing receipt or "Receipt needed: seed_receipt:S-114 from a certified seed order", and two buttons: `Relicense` and `Order certified seed`.
- **Relicense drawer:** lot identity, `Engine quote $500.00 (set by the engine)`, a read-only price field echoing "ignored - the engine sets the price", cash before and after, and a confirm that ends in a receipt with the engine amount and the chip returning to licensed. If the domain cannot dry-run, the drawer itself carries the quote and cash-after.
- **Seed ticket:** one card per contract - status, programme, delivery day and slot, committed and delivered quantity with unit, base price or Not published, `Premium +$0.18/bu`, shortfall rate, fees or Not published, `Net estimate $X` and, once a receipt exists, `Settled $Y` on a separate line. The estimate badge stays only on estimate rows.
- **Plant flow:** when a seed lot is in inventory, make the lot a visible required choice with its SKU, purity and licence badges; a saved-seed lot is disabled with `Relicense` inline. Review runs the existing dry run and shows the gate result before commit.
- **Isolation entry:** measured-distance stepper bounded to the block, neighbouring-crop picker, the engine's required distance, and a live `210 m of 200 m - met` margin before filing.
- **One primary action per lot,** chosen from its state: `File isolation evidence`, `Relicense`, `Sample the lot`, or `Sell lot`; the rest sit under a menu.

## Data and server needs

- `SeedLotView` should expose the sample date (already present), a pending purity state, the engine's breach consequence if one is ever published, and the approved SKUs for the lot's programme so the SKU badge can say what is approved (`isApprovedSeedSku`, `specialty-contracts.ts:582-594`).
- `SeedTicketView` needs the contract status, base price, discount or premium lines, fees, estimated net and a settled net where a receipt exists; the persisted lot stores only book value today (`observation.ts:2798-2803`).
- `plant_field` already accepts a dry run (`registry.ts:234-246`); the UI needs `seedLotId` promoted out of More options and the dry-run result surfaced with its gate code.
- `relicense_seed` needs a preview block (engine quote, cash after) or a dry-run domain entry, and the `seed_receipt` marker needs a writer in the seed-purchase path (`inputs.ts:540-551`).
- `record_isolation` should return the required distance it used (`markets-specialty.ts:730-757`) so the form shows 50 m before entry.
- The florist recurring programme is filtered out of the seed ticket by the approved-SKU test (`observation.ts:2739-2747`); if florist deliveries are meant to appear anywhere, they need their own projection.
- The AI cockpit needs a seed domain and per-call deltas (SKU gate, isolation, refuge, fine) rather than the current pest/market split (`decision-trace.ts:64`, `:77`).

## Accessibility

- **Keyboard:** Crops desk -> Seed section -> lot row -> action -> dialog -> Review -> receipt, with Escape closing and focus returning to the row; the action dialog already traps and restores focus (`action-dialog.tsx:137`).
- **Names:** every per-lot button includes the lot: "Relicense lot S-114", "Sell lot S-114", "File isolation evidence for Field 2" - the current labels repeat without context (`seed-production-card.tsx:150-182`).
- **No colour-only purity:** met, short, pending and breached each carry a word and a value beside the tone (`seed-production-card.tsx:104-118` is the pattern to keep).
- **Units and figures:** m, %, ac, bu, $/bu and $ with `tabular-nums`; the ticket keeps the unit on every line (`seed-production-card.tsx:212-221`).
- **360 px:** the lot rows and ticket already wrap (`seed-production-card.tsx:74-127`, `196-221`); the new purity card must stack as labelled rows and the margin bar must have a text equivalent.
- **Reduced motion:** the margin bar does not animate; final values appear.
- **Axe:** the Seed section with the relicense drawer open must be clean of serious/critical violations, and the saved-seed banner should be a heading plus text, with `role="alert"` only when it newly appears.

## Player mental model and learnability

- **Prerequisites:** seed is different from grain; some traits are licensed; a field can contaminate a neighbour.
- **Likely misconception:** a seed crop is just a grain crop with a better price. The board must show the SKU gate, isolation and refuge as the conditions of that price, not as paperwork after it.
- **First success:** a seed lot with all purity gates met and a ticket that shows the seed premium over the grain baseline.
- **Teaching order:** SKU identity, then isolation, then refuge, then saved seed, then relicensing, then the ticket.
- **Safe practice:** practice mode with one seed field; evidence can be filed and inspected before a lot is sold, and a relicense is quoted before it posts.

## Usability risks

- **The seed premium is assumed without the gates.** Prevention: purity and SKU state sit beside the value on every lot row. Recovery: the breach banner names the failed gate and its two remedies.
- **The saved-seed fine is read as already charged, or posts twice.** Prevention: one fine state with a receipt and the exact posting rule. Recovery: the journal links the single fine line and the card says which posting it is.
- **The relicense price is believed settable.** Prevention: the drawer shows the engine quote and marks any typed value as ignored. Recovery: the receipt is the engine amount.
- **A commercial grain lot is sold as seed.** Prevention: the SKU badge on every lot and a seed-path label on the sale. Recovery: the ticket states the path it settled through.
- **A pending purity test reads as failed or zero.** Prevention: `Pending` with the last known result and its date. Recovery: the sample action or the journal entry.
- **Planting without a seed lot silently grows a grain crop.** Prevention: the seed lot is a visible required choice when seed is in inventory, with the gate shown in Review. Recovery: the refusal keeps the inputs and offers the relicense path.

## Emotional experience and pacing

- **Before:** pride in growing something another farmer will plant.
- **During:** careful attention to margins and documentation - a grower's craft with a compliance edge.
- **After:** satisfaction when the gates are met and the ticket settles; a lesson, not a scolding, when a margin is short.
- **Peak and ending:** the peak is a clean seed ticket with the premium; the ending is the second seed year's summary. Remove the feeling of blind paperwork: every gate shows its number and its consequence.

## Juice and feedback moments

- **Purity gates met** (level 2): the isolation and refuge rows turn to met with their margins; reduced motion: static rows; sound: none.
- **Relicense settles** (level 2): the quote posts and the lot chip returns to licensed; reduced motion: final values; sound: one paper sound, opt-in.
- **Seed ticket settles** (level 3): the premium line counts to its settled value above the grain baseline; reduced motion: final ticket; sound: none - a milestone, so one loud event at most.

## Open questions

- Should the grain-versus-seed difference be shown as two side-by-side tickets the first time?
- Is isolation best taught as a distance ring on the map or as a number in a table?
- How much of the trait-license world should a first seed year include?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every lot shows its SKU approval state and purity state beside its value.
- [ ] Isolation and refuge show required versus actual with a breach consequence.
- [ ] A saved-seed refusal offers the relicense path and its engine quote.
- [ ] The relicense field marks any typed price as ignored.
- [ ] The seed ticket settles through the specialty path and says so.
- [ ] No raw tool name, JSON or id appears on the Seed lot board, purity card or seed ticket; lots are picked by crop, variety and SKU.
- [ ] Planting shows the SKU gate, isolation and refuge margins before it commits, and a saved-seed refusal keeps the inputs with the relicense path.
- [ ] The relicense field visibly marks a typed price as ignored and confirms the engine quote, and the receipt is the engine amount.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the seed settlement rule: a seed lot settles through the specialty path and never as a commercial grain lot.

## Core dependencies (out of scope)

- Seed SKU approval, purity gates, isolation and refuge requirements are engine authority (`specialty-contracts.ts:290-420`, `:619-633`).
- Saved-seed trait rules and fine amounts are engine/catalog truth (`specialty-contracts.ts:379-407`).
- Relicensing quotes are engine-derived; the UI never sets them (`inputs.ts:553-581`).
- Specialty lot grading and settlement prices are engine truth; the net is priced at delivery, so the ticket line stays an estimate until the receipt posts (`observation.ts:2798-2803`).
- Whether a breach downgrades or blocks a lot is decided at settlement and is not persisted on the lot (`observation.ts:2809-2813`).
- The `seed_receipt:<lotId>` marker's writer and any settled-ticket projection are engine/server work, not UI.
