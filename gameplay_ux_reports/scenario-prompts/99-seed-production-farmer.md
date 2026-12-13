# Seed-production farmer (seed SKUs as the product) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/99-seed-production-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - there is no seed surface: the Crop desk shows seed inventory and a population gauge, while SKU approval, purity, isolation, refuge, saved-seed licence state and the seed ticket exist only as engine tools reachable through generic Manual forms.

## What the prompt asks for

- Keep seed identity: an approved seed SKU follows the crop from planting to lot, distinct from a commercial grain crop.
- Meet purity gates: isolation distance and refuge respected, with a breach that downgrades or blocks the lot.
- Never replant saved trait seed: the fine posts once and the planting is refused.
- Relicense legitimately: restore a purchase at the engine quote, ignoring caller prices.
- Settle as seed: revenue goes through the specialty path with a seed ticket, not a grain default.
- Repeat a seed year with the invariants intact.
- Guided Farm surfaces: a Seed desk with Seed lot board, Purity card, Saved-seed alert, Relicense drawer, Seed ticket, suggestion cards ("Isolation buffer short on Field 2 - 180 m of 200 m"), journal and inbox.
- Manual: relicense seed, file specialty document and record isolation, with lot and field pickers.
- AI cockpit: a seed view of calls and deltas - SKU gate, isolation, refuge, fines, relicensing, settlement, rejected calls with codes.
- Accessibility: keyboard path, no colour-only purity, units everywhere, table mode, reduced motion, and 8th-grade copy explaining SKU, isolation, refuge, purity, relicense and trait on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seed lot board: SKU badge, purity, isolation metres, refuge %, licence, quantity, value | no | partial | no | The Crop desk seed list is product-level inventory plus a population gauge (`crop-desk.tsx:274,442-490`; `input-plan.ts:406-470`); it has no SKU, purity, isolation, refuge or licence fields |
| SKU gate decides whether the planting is a seed crop | no | partial | partial | Engine gate (`registry-work-order-planting.ts:1262-1276,2044-2065`); the Plant action exposes no `seedSkuId` input (`action-catalog.ts:44-52`); entity options have no seed lot (`entity-options.ts:36-75`) |
| Isolation evidence with required versus measured | no | partial | no | `record_isolation` exists as a tool (`markets-specialty.ts:698-765`); there is no Purity card and no suggestion |
| Refuge required versus planted | no | partial | no | Engine refuge gate (`registry-work-order-planting.ts:1556-1592`); nothing renders the requirement or the planted share |
| Saved-seed alert: lot, trait, fine, refused planting, relicense path | no | partial | no | `relicense_seed` (`inputs.ts:516-602`); saved-seed refusal in the planting path (`registry-work-order-planting.ts:1108-1120`); no alert card |
| Relicense drawer with the engine quote and an ignored price field | no | partial | no | The tool exists (`inputs.ts:516-602`), but `seedLotId` is not an entity option (`entity-options.ts:17-31,36-75`), so the player types an id, and no quote is previewed |
| Breach consequence: downgraded versus blocked | no | no | no | Engine grades the lot through `markets-specialty.ts:300-358`; the distinction is never shown |
| Seed ticket: lot, quantity, purity grade, base, premium, fees, net, path | partial | yes | partial | `settle-specialty` action (`action-catalog.ts:534-540`); the generic ticket parser labels premium/fee/net (`settlement-preview.ts:37-68,146-190`); the path is not named |
| Planting preview states the SKU result and the approved list | no | partial | partial | The action dialog previews the engine result generically (`action-dialog.tsx:250-340`); the Plant form has no SKU field, so the gate is invisible until refusal |
| Warnings: isolation short, refuge short, saved seed, unlicensed, downgraded | no | partial | partial | Engine refusal codes only; the journal and inbox show the raw outcome without a seed-specific next action |
| Empty state: "No seed lots yet. Plant an approved seed SKU..." | no | n/a | n/a | No Seed desk exists; the Crop desk says "No seed lots reported" (`crop-desk.tsx:444`) |
| Repeat a seed year with invariants intact | no | no | no | No lot identity state is surfaced between seasons |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no Seed desk and no `seed` slice in `DeskViews` (`protocol.ts:931-962`); seed identity lives only in inventory and engine state.
- No SKU badge appears anywhere in the UI: the approved SKU is enforced in an engine refusal (`registry-work-order-planting.ts:2044-2065`) but never shown as a state beside a lot.
- Purity, isolation and refuge are generic tool forms, not a card that shows required versus measured and says whether a breach downgrades or blocks.
- There is no saved-seed alert; the fine and refusal are discovered only by running `relicense_seed` and typing a lot id the UI does not offer.
- The seed lot picker is missing: `seedLotId` is not in `buildEntityOptions`, and the `lotId` aliases point at inventory or source lots, not seed lots with identity (`entity-options.ts:17-75`).
- Seed terms are absent from the glossary: it has seedbed, stand and emergence (`glossary.ts:20-42`) but not SKU, isolation, refuge, purity, relicense or trait.
- The seed ticket path is not named; the generic preview groups premium, fee and net (`settlement-preview.ts:37-68`) but cannot say the lot settled through the specialty seed path.
- `ignoredArgs` is not rendered by the outcome banner, so a typed relicense price is silently dropped instead of visibly ignored.
- There is no seed view in the AI cockpit; the decision trace maps plant to crops and settle to market, while seed tools fall into the ungrouped bucket (`decision-trace.ts:1-17`).
- No practice path lets a student plant one seed field, file evidence and inspect a lot before selling.

## Proposed UX

- Add a **Seed** sub-tab under the Crop desk with a summary strip: seed lots, purity breaches, saved-seed holds and the next isolation need. The desk opens on the board, not on a form.
- **Seed lot board:** one row per lot with lot id, crop and variety, SKU badge (approved or not), purity state with a word, isolation margin in metres, refuge percent, licence chip, quantity and value. Each row has exactly one enabling action.
- **Purity card:** expanding a row shows isolation required versus measured and refuge required versus planted as labelled bars, plus a breach banner that names the failed gate and says "downgraded" or "blocked" with its cash consequence. A File evidence button opens the isolation form with field and lot prefilled.
- **Saved-seed alert:** a distinct card for a licence-blocked lot with the trait, the single fine posting and its receipt, the refused planting, and a Relicense action that shows the engine quote.
- **Relicense drawer:** lot details, the engine quote, and a price field that echoes any typed value as "ignored - the engine sets the price". Confirm posts the receipt at the engine amount.
- **Seed ticket:** the specialty settlement preview rendered as lot, quantity, purity grade, base price, premium or discount lines, fees and net, with estimate/settled markers and a line that says "settled through the specialty seed path".
- **Plant preview:** before commit, show the SKU gate result ("SKU seed-corn is approved for this programme" or "not approved - this harvest will be a commercial grain lot"), the approved SKU list and the isolation block the field sits in.
- **Journal and inbox:** every refusal keeps the inputs and offers the next valid action - file isolation, relicense, choose another field or sell as grain.
- Use progressive disclosure: board always visible; purity card, saved-seed alert and relicense drawer one layer down; the raw tool form stays in Manual.
- Empty state: "No seed lots yet. Plant an approved seed SKU to start a seed crop."
- One drawer open at a time; the board stays visible behind it so the student keeps the lot in context.

## Data and server needs

- Add a typed `seed` slice to `DeskViews` (`protocol.ts:931-962`): lot id, productId, crop and variety, approved SKU, SKU approved flag, purity metrics, isolation measured and required, refuge planted and required, licence state, trait, fine and relicense quote, quantity and value.
- Source the identity from the existing seed chain in `seedChainForLot` (`markets-specialty.ts:216-253`) and the lot/field identity records (`markets-specialty.ts:300-358`); do not re-derive purity in the client.
- Project the saved-seed state and quote from `relicense_seed` (`inputs.ts:516-602`) and its enabling reference in `varieties.ts:347`.
- Add `seedLotId` to `buildEntityOptions` from inventory seed lots so relicense and isolation forms use a picker (`entity-options.ts:36-75`).
- Carry `ignoredArgs` through `PreviewResult` and `TurnResultView` into the outcome banner so the price echo is visible (`outcome-banner.tsx:1-30`).
- Project contract delivery windows, slots and shortfall charges so a seed ticket can show its window (`specialty-contracts.ts:537-556`).
- Map seed tools to a decision-trace domain so the AI cockpit groups them (`decision-trace.ts:1-17`).
- Keep `redactSeeds` in force; prices, quotes and lot values must survive redaction.

## Accessibility

- Keyboard path: map -> Crop desk -> Seed sub-tab -> lot row -> action -> dialog -> confirm; focus is trapped in the drawer and restored to the row on close.
- No colour-only purity: each state carries a word (met, short, breached, pending) and a value, not just a green or red bar.
- Units everywhere with tabular figures: metres, percent, bushels, $/bu and dollars.
- A table mode for the lot board and a text summary for the purity card, both fed by the same projection.
- Reduced motion stops margin-bar animation; final values appear and no meaning depends on the fill.
- 8th-grade copy with glossary chips on first use for SKU, isolation, refuge, purity, relicense and trait; those entries do not exist yet (`glossary.ts:20-42`).

## Player mental model and learnability

- **Prerequisites:** seed is different from grain; some traits are licensed; a field can contaminate a neighbour.
- **Likely misconception:** a seed crop is just a grain crop with a better price. The board must show the SKU gate, isolation and refuge as conditions of that price, with the premium beside them.
- **First success:** a seed lot with every purity gate met and a ticket that shows the seed premium over the grain baseline.
- **Teaching order:** SKU identity, then isolation, then refuge, then saved seed, then relicensing, then the ticket.
- **Safe practice:** practice mode with one seed field; evidence can be filed and inspected before a lot is sold, and a relicense is quoted before it posts.

## Usability risks

- **The seed premium is assumed without the gates** - prevention: the lot board shows purity and SKU state beside the value; recovery: the breach banner names the failed gate and the cash effect.
- **A saved-seed fine posts twice** - prevention: the alert shows one posting and its receipt; recovery: the journal links the single fine line.
- **The relicense price is typed by the player and believed** - prevention: the field echoes the input as ignored and shows the engine quote; recovery: the receipt is the engine amount.
- **A commercial grain lot is sold as seed** - prevention: an SKU badge on every lot; recovery: the ticket states the path it settled through.
- **A breach consequence is misread** - prevention: the banner says downgraded or blocked with the value delta; recovery: the purity card links the gate explanation.

## Emotional experience and pacing

- **Before:** pride in growing something another farmer will plant.
- **During:** careful attention to margins and documentation - a grower's craft with a compliance edge.
- **After:** satisfaction when the gates are met and the ticket settles; a lesson, not a scolding, when a margin is short.
- **Peak and ending:** the peak is a clean seed ticket with the premium; the ending is the second seed year's summary. Remove the feeling of blind paperwork: every gate shows its number and its consequence.

## Juice and feedback moments

- **Purity gates met** (level 2): the isolation and refuge rows turn to met with their margins; reduced motion: static rows; sound: none.
- **Relicense settles** (level 2): the quote posts and the lot chip returns to licensed; reduced motion: final values; sound: one paper sound, opt-in.
- **Seed ticket settles** (level 3, milestone): the premium line counts to its settled value above the grain baseline; reduced motion: final ticket; sound: none.

## Open questions

- Should the grain-versus-seed difference be shown as two side-by-side tickets the first time?
- Is isolation best taught as a distance ring on the map or as a number in a table?
- How much of the trait-license world should a first seed year include before it becomes paperwork?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every lot shows its SKU approval state and purity state beside its value.
- [ ] Isolation and refuge show required versus actual with a breach consequence.
- [ ] A saved-seed refusal offers the relicense path and its engine quote.
- [ ] The relicense field marks any typed price as ignored.
- [ ] The seed ticket settles through the specialty path and says so.

## Core dependencies (out of scope)

- Seed SKU approval, purity gates, isolation and refuge requirements are engine authority.
- Saved-seed trait rules and fine amounts are engine/catalog truth.
- Relicensing quotes are engine-derived; the UI never sets them.
- Specialty lot grading and settlement prices are engine truth.
