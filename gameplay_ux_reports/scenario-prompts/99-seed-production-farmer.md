# Seed-production farmer (seed SKUs as the product) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/99-seed-production-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and this is one of the best-covered scenario prompts in the current tree. The Seed production card renders one row per seed lot with SKU approval, purity, isolation measured vs required, refuge, licence state, quantity, value and a saved-seed/fine/relicense path (`src/_astro/src/components/game/seed-production-card.tsx:67-188`), plus a seed ticket and an explicit unpublished list (`:189-233`). The glossary defines seed SKU, isolation, refuge, purity, relicense and trait (`src/_astro/src/game/glossary.ts:676-718`) and suggestions flag saved-seed blocks and short isolation (`src/_astro/src/game/suggestions.ts:352-375`). Gaps remain: the card prints a raw `lotId` in monospace (`:76`), purity is shown as a value rather than a downgrade-vs-block gate, and there is no plant preview showing SKU gate and margins before commitment.

## What the prompt asks for

- Keep seed identity: an approved SKU follows the crop from planting to lot, distinct from a commercial grain crop.
- Meet purity gates: isolation distance and refuge respected; a breach downgrades or blocks the lot.
- Never replant saved trait seed: the fine posts once and planting is refused.
- Relicense legitimately at the engine quote, with caller prices ignored.
- Settle as seed through the specialty path, not a grain default.
- Repeat a seed year with invariants intact.
- Show a deal before commitment: SKU gate, isolation/refuge margins, fine and relicense quote.
- Keep a pending purity test labelled pending, not failed or zero.
- Never hide whether a breach downgrades versus blocks, or that the quote comes from the engine.
- End filing, relicensing and sale in an in-dialog receipt with "File another" / "Sell another lot".
- Keep lots picked by crop, variety and SKU rather than a typed lot id or SKU id.

## Current UX support

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seed lot board: SKU, purity, isolation, refuge, licence, value | yes | yes | partial | `seed-production-card.tsx:67-132` renders one row per lot with all fields; `seedDesk` projection (`src/_astro/src/game/desk-views.ts:165-167`) |
| SKU approval distinct from commercial grain | yes | yes | partial | `SKU ... · not approved` badge and "No SKU recorded" (`seed-production-card.tsx:82-91`); glossary `seed-sku` (`glossary.ts:676-681`) |
| Isolation required vs measured, breach consequence | partial | yes | no | `${measured} m of ${required} m - met/short` (`seed-production-card.tsx:106-109`); no downgrade-vs-block wording on the row |
| Refuge required vs planted | yes | yes | no | `${acres} of ${total} ac (${pct}% required) - met/short` (`seed-production-card.tsx:113-116`) |
| Purity state and off-type gate | partial | yes | partial | `Purity ${pct}` and off-type chips (`seed-production-card.tsx:69-71,103`); no downgrade/block verdict |
| Saved-seed refusal and one-time fine | yes | yes | partial | "Saved trait seed: planting is refused and the ${fine} fine posts once at relicense" (`seed-production-card.tsx:135-144`) |
| Relicense at engine quote, typed price ignored | partial | partial | no | Relicense button with `money(lot.fineCents)` (`seed-production-card.tsx:146-158`); no quote field echoing a typed value as ignored |
| Specialty-path settlement and seed ticket | yes | yes | partial | Seed ticket with settled lots, delivery slot (`seed-production-card.tsx:189-221`); `settle_specialty_contract` tool (`src/_elysia/app/tests/seed-desk-ticket.test.ts:95`) |
| Pending test not read as failed/zero | partial | partial | no | Card has an `unpublished` list (`seed-production-card.tsx:233`); no explicit "pending" test row |
| Deal before commitment | partial | partial | no | Preview digest/hash (`action-dialog.tsx:516-546`); no SKU/isolation/refuge/fine block before planting; some tools cannot be previewed (`:427-428`) |
| In-dialog receipt with "File another" / "Sell another lot" | partial | partial | no | Generic receipt stage (`action-dialog.tsx:476-506`); no gate/fine/ticket lines or repeat verb |
| Lots picked by crop, variety, SKU | partial | partial | no | Card prints `font-mono lotId` (`seed-production-card.tsx:76`) and relicense/sell open with `lotId` (`:155,179`) |
| Teaching and empty state | yes | n/a | no | Empty state "No seed lots yet..." (`seed-production-card.tsx:40-42`); glossary seed terms (`glossary.ts:676-718`) |
| Keyboard, table mode, 360 px | partial | partial | no | Seed ticket is a labelled list; focus trap (`action-dialog.tsx:166`); glossary `seed-isolation`, `seed-refuge`, `seed-purity` |

## Gaps

- **Raw lot id on the player surface.** The board prints `lot.lotId` in monospace (`seed-production-card.tsx:76`) and relicense/sell actions pass `lotId` (`:155,179`), where the prompt asks for picking by crop, variety and SKU badge.
- **Breach consequence is not a gate verdict.** Isolation/refuge show `met`/`short` (`seed-production-card.tsx:106-116`) and off-type is a chip (`:69-71`), but nothing says whether the lot is *downgraded* or *blocked*; the row note says "settlement grades the lot" (`:132`).
- **No plant preview with SKU gate and margins.** Nothing shows the SKU gate result, isolation/refuge margins and fine risk before a planting commits.
- **No typed-price-ignored echo.** The relicense button shows the fine amount (`seed-production-card.tsx:158`) but there is no field echoing any typed value as "ignored - the engine sets the price".
- **Pending tests are not explicit.** The card has an `unpublished` list (`:233`) but no "pending, last known result and date" row.
- **Settlement path label on the card.** The ticket shows settled lots and slot (`:189-221`) but the specialty-vs-grain path is only asserted in a test (`seed-desk-ticket.test.ts:95`), not stated on the player surface.
- **Receipt/Escape limits.** Escape only raises a dirty-discard prompt and returns in the receipt stage (`action-dialog.tsx:262-271`).

## Proposed UX

- **One Seed desk** as a tab in the desk family: Seed lot board at the top, Purity card and Saved-seed alert below, Relicense drawer and Seed ticket opened from a row. No new shell — reuse the existing card (`seed-production-card.tsx:22-49`).
- **Seed lot board (always visible):** keep crop, variety, SKU badge, purity, isolation/refuge margins, licence chip, quantity and value (`:67-132`) but replace the monospace lot id with a named label (crop + variety + SKU + prefix) and add a `Downgraded` / `Blocked` / `Met` gate chip with the reason.
- **Purity card:** required vs measured isolation in metres and required vs planted refuge %, each with a breach banner naming the failed gate and its consequence (downgrade vs block). Reuse the `met`/`short` text already present (`:106-116`).
- **Saved-seed alert and Relicense drawer:** keep the one-time fine line (`:135-144`); add the engine quote next to any price field with any typed value echoed as "ignored - the engine sets the price", and a receipt showing the engine amount.
- **Plant preview and seed ticket:** a before-commit block with SKU gate, isolation/refuge margins and fine risk; the ticket states "settled through the specialty path" and shows estimate/settled markers, with "pending" for an unpublished test.
- **Primary flow:** Seed desk -> lot board -> read purity gates -> file isolation evidence -> relicense if saved -> plant -> sell -> ticket. AI cockpit gets a seed job view with gate state and codes; Manual keeps the schema forms.

## Data and server needs

- Publish per-lot gate verdict (`met`/`downgraded`/`blocked`) and the failed gate's reason so the card can state downgrade vs block instead of inferring it.
- Publish a named lot label (crop, variety, SKU, prefix) so the board can stop printing `lotId` (`seed-production-card.tsx:76`) while the action still receives the id.
- Publish the relicense quote and a flag that any caller price is ignored, with the engine amount as the receipt.
- Publish pending-test state (last known result and date) in the `unpublished` rows (`seed-production-card.tsx:233`) rather than a blank.
- Publish the settlement path label ("specialty") on the ticket view, not only in a test (`seed-desk-ticket.test.ts:95`); keep `redactSeeds`.
- Keep glossary `seed-sku`, `seed-isolation`, `seed-refuge`, `seed-purity`, `seed-relicense`, `seed-trait` (`glossary.ts:676-718`) and reuse the saved-seed/isolation suggestions (`suggestions.ts:352-375`).

## Accessibility

- Keyboard path: Seed desk -> lot row -> purity/Relicense/Sell -> preview -> receipt, focus trapped and restored (`action-dialog.tsx:166,282-284`), visible dismiss because Escape is gated (`:262-271`).
- No colour-only purity: each state has a word (`met`, `short`, `breached`) and a value; gate chips carry icon + word.
- Units everywhere: m, %, ac, `$`, tabular figures; pending reads "pending", never a failed or zero value.
- The lot board has a table/list mode and the purity card a text summary; at 360 px the board and ticket stack as labelled rows with no horizontal overflow, 44 px gate/relicense/sell controls, axe clean with the relicense drawer open.

## Player mental model and learnability

- **Prerequisites:** seed is different from grain; some traits are licensed; a field can contaminate a neighbour.
- **Likely misconception:** a seed crop is just grain with a better price. Correction: the board shows SKU, isolation, refuge and purity beside the value (`seed-production-card.tsx:82-132`).
- **First success:** a seed lot with all gates met and a ticket showing the seed premium.
- **Teaching order:** SKU identity, isolation, refuge, saved seed, relicensing, ticket. Reuse glossary seed terms (`glossary.ts:676-718`).
- **Safe practice:** practice mode with one seed field; evidence filed and inspected before a sale; relicense quoted before it posts.

## Usability risks

- **Seed premium assumed without gates** - prevention: board shows purity/SKU beside value (`seed-production-card.tsx:82-132`); recovery: breach banner names the failed gate.
- **Saved-seed fine posts twice** - prevention: card says it posts once at relicense (`:138-139`); recovery: journal links the single fine line.
- **Typed relicense price believed** - prevention: field echoes typed value as ignored beside the engine quote; recovery: receipt is the engine amount.
- **Commercial grain sold as seed** - prevention: SKU badge on every lot (`:82-91`); recovery: ticket states the settlement path.
- **Pending test read as failed/zero** - prevention: "pending" with last known result; recovery: test action or journal entry (`:233`).
- **A relicense field that looks like it sets price** - prevention: explicit "ignored - the engine sets the price" beside the quote; recovery: engine-amount receipt.

## Emotional experience and pacing

- **Before:** pride in growing something another farmer will plant.
- **During:** careful attention to margins and documentation — a grower's craft with a compliance edge.
- **After:** satisfaction when gates are met and the ticket settles; a lesson when a margin is short.
- **Peak and ending:** a clean seed ticket with the premium; the ending is the second seed year's summary. Remove blind paperwork: every gate shows its number and consequence.

## Juice and feedback moments

- **Purity gates met** (level 2): isolation and refuge rows turn to `met` with margins; reduced motion: static rows; sound: none.
- **Relicense settles** (level 2): quote posts and lot chip returns to licensed; reduced motion: final values; sound: one paper sound, opt-in.
- **Seed ticket settles** (level 3, milestone): premium line counts to its settled value above the grain baseline; reduced motion: final ticket; sound: none.

## Open questions

- Should grain-vs-seed be shown as two side-by-side tickets the first time?
- Is isolation best taught as a distance ring on the map or a number in a table?
- How much of the trait-license world should a first seed year include?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every lot shows SKU approval and purity state beside its value (`seed-production-card.tsx:82-132`).
- [ ] Isolation and refuge show required vs actual with a downgrade/block consequence.
- [ ] A saved-seed refusal offers relicense with the engine quote.
- [ ] The relicense field marks any typed price as ignored.
- [ ] The seed ticket settles through the specialty path and says so on the surface.
- [ ] Lots are picked by crop, variety and SKU, not the monospace id (`seed-production-card.tsx:76`).
- [ ] Planting shows SKU gate and margins before commit, and a saved-seed refusal keeps the inputs.
- [ ] A pending test is labelled pending with its last known result, never zero.
- [ ] The desk is keyboard-complete with a visible dismiss, axe-clean, and free of horizontal overflow at 360 px.
- [ ] A test names the seed settlement rule: a seed lot settles through the specialty path and never as a commercial grain lot.

## Core dependencies (out of scope)

- Seed SKU approval, purity gates, isolation and refuge requirements are engine authority; the UI displays the verdict (`seed-production-card.tsx:67-132`).
- Saved-seed trait rules, one-time fines and relicense quotes are engine/catalog truth; the UI never sets them.
- Specialty lot grading and settlement prices are engine truth; the ticket states the path it settled through.
- If the engine cannot publish a pending test result or a per-lot downgrade/block verdict, the card shows an honest "pending"/"not published" state rather than a guess.
