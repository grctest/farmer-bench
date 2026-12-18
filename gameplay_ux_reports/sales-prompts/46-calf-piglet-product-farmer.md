# Young-stock product sales - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/46-calf-piglet-product-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine carries species-specific weaned products, weaning minimums, a weaning gate and grade multipliers, and both `process_livestock` and `send_to_processing` settle graded livestock payouts. But the dashboard has no young-stock list, product card or honest no-market state; the guided form never names the product, the grade multiplier appears only in the result, and the payout is booked as a receivable while the receipt shows it as a bare number.

## What the prompt asks for

- Each young animal treated as a product with a species, grade and buyer, not a generic animal.
- Honest coverage: a species with no catalog product says so and offers a real alternative.
- Grade multipliers that visibly change the quote per species.
- A simple sale: choose animals, preview, confirm, settle.
- Separate, understandable cow-calf and farrow-to-feeder loops.
- A young-stock list with species, tag, age, weight, grade and status.
- A product card with catalog name, species badge, grade band, quote and "what affects this price".
- A sale dialog titled by species, with a bounded head count and a read-only grade multiplier.
- A no-market state as a full card with `See pig enterprise` and `Keep`, never a zero quote.
- An in-dialog ticket naming species, head count, weight, grade, price per cwt, gross, fees and net.
- A failed sale that leaves the herd unchanged and names the attempted species.
- Accessible species badges (icon plus text), lb and kg, per-head and total money, and a status announcement for the no-market card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Young-stock list by species | no | no | no | No component lists young stock; the Animals desk is a herd board (`src/_astro/src/components/game/animals-desk.tsx:3031-3145`) and the observation publishes only `weanedHeadPremiumCents` (`src/_elysia/app/src/sessions/observation.ts:2606-2660`), not weaned head or age |
| Product lookup per species | partial | partial | partial | The engine maps species to `beef-calf`, `lamb` or `piglet` (`src/farmbench/engine/livestock-growth.ts:269-284`); the guided `species` field is a free label (`src/_astro/src/game/action-fields.ts:910-920`) and no product picker exists |
| Honest no-market state | no | no | no | An unmapped or unknown product is a code (`src/farmbench/tools/registry/animal-care.ts:1199-1209`); no card and no alternative verbs |
| Grade multiplier visible and changing | partial | partial | partial | The processor derives the grade and multiplier (`src/farmbench/tools/registry/markets.ts:1650-1685`, `:1996-1997`); the live summary has no grade row (`src/_astro/src/game/action-summary.ts` has no `send_to_processing` case) |
| Bounded head count by species | partial | partial | partial | `headCount` is a min-1 integer field (`action-fields.ts:913`); the per-species maximum is enforced only server-side (`markets.ts:1501-1512`, `animal-care.ts:1181-1187`) |
| Preview with species, weight, gross, fees, net | partial | partial | partial | The generic Review dry run shows the outcome (`src/farmbench/tools/registry.ts:235-247`); `payoutCents` is not a net key, so no settlement ticket builds (`src/_astro/src/game/settlement-preview.ts:63-66`, `:179-194`) |
| Correct cohort leaves on confirm | yes | yes | partial | Processing removes head from the named herd only (`markets.ts:1871-1889`); a species mismatch is refused before any removal (`:1489-1500`) |
| In-dialog ticket naming the species | partial | partial | partial | The receipt shows settlement-shaped lines (`action-dialog.tsx:1006`); species, grade and multiplier are in the result (`markets.ts:1953-2015`) but not on a designed ticket |
| Failed sale leaves the herd unchanged | yes | yes | partial | Every validation returns the original state (`animal-care.ts:1170-1187`, `markets.ts:1424-1449`) |
| Retained replacement marked | no | no | no | No retained status is shown in the list or sale form; no `Keep as replacement` verb exists |
| Guided tutorial for one species | no | no | no | Objectives cover a generic `sell` only (`src/_astro/src/game/tutorial.ts:127-131`); no young-stock objective exists |
| AI young-stock view | no | no | partial | Only the animals domain in the decision trace (`src/_astro/src/game/decision-trace.ts:5-50`, `decision-trace-panel.tsx:163-230`) |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- No young-stock surface at all. `weanedHead` is used by the engine (`animal-care.ts:1221-1227`) but is not projected into the herd observation (`observation.ts:2606-2660`), so the dashboard cannot list saleable calves without a new field.
- The weaned-product sale is unreachable from Guided Farm: `process_livestock` is an uncovered Manual tool, while the guided verb is `send_to_processing` (`src/_astro/src/game/action-catalog.ts:1191-1197`), whose form has no `product` input (`action-fields.ts:910-920`).
- The default product for a calf herd is the cull product, not the weaned product: `process_livestock` falls back to `CULL_PRODUCT_BY_SPECIES` (`animal-care.ts:1188-1192`), so a beef calf defaults to `cull-cow` while `weanedSaleProductId` says `beef-calf` (`livestock-growth.ts:269-284`). The weaning gate only runs when the caller passes the weaned product explicitly (`animal-care.ts:1218-1257`).
- A species with no product is a raw `UNKNOWN_PRODUCT` code (`animal-care.ts:1199-1209`), not a card that says `no market yet` with `Raise to market weight` or `Keep for breeding`.
- No grade multiplier in the preview. The grade is computed at settlement (`markets.ts:1650-1685`) and returned (`:1996-1997`), but the form and summary never show it.
- No retained-replacement state or `Sell anyway?` warning.
- No settlement ticket: `payoutCents` and `basePayoutCents` fail the net-key match (`settlement-preview.ts:63-66`, `:179-194`), leaving only the receipt lines (`action-dialog.tsx:1006`).
- The `species` field is a free label while the engine validates it against the herd (`markets.ts:1489-1500`); a student can type a species with no relation to the selected herd and only learn at submit.
- The processor payout is a receivable, not cash: the handler books a `processing` scheduled item collected on the pickup day (`markets.ts:1890-1901`) and posts to `receivables` (`:1902-1913`), but the receipt never states the pickup day or that the money is not in the bank yet - the `pickupDay`/`dueDay` keys are not settlement-shaped.
- The receipt speaks engine: `OutcomeBanner` shows raw cents without money formatting and a raw `Code:` line (`src/_astro/src/components/game/outcome-banner.tsx:596-615`).
- Weight and grade are not on the guided form; a student cannot see the animals or their weights, only a herd and a head count.

## Proposed UX

- **Young stock card** on the Animals desk: rows grouped by species with an icon, tag or head, age, weight, grade band, status (`Saleable`, `Too young`, `No market`) and one `Sell` action per saleable group; a species filter chip row at the top.
- **Product card** per species: product name (`Beef calf`, `Feeder piglet`), species badge, grade band, the current quote and a `What moves this price` line (weight, grade, season).
- **Sale sheet** titled by species (`Sell beef calves`): animal picks with weights, a read-only grade multiplier row (`Grade A x1.00`), a bounded head count defaulted to all eligible, a buyer line, the pickup day, fees and net; no price or multiplier input.
- **No-market card** as a full card, not a dimmed button: `Piglets have no livestock product on the market yet. Raise them to market weight or keep them for breeding.` with `See pig enterprise` and `Keep` at 44 px.
- **Review block** before Confirm: species, head count, total weight, grade multiplier, price per cwt, gross, fees, net and `Paid on pickup day N`; a no-market species shows `no market yet` with no zero or placeholder price.
- **In-dialog ticket** after Confirm: species, head count, total weight, grade, price per cwt, gross, fees, net and pickup day, then `Sell another` and `Done`.
- **Failed sale** keeps the herd unchanged and names the attempted species with the next action (`Keep growing - about 21 days`).
- Primary flow: young-stock card -> product card -> select -> review -> confirm -> ticket -> keep or sell the next batch.

## Data and server needs

- Project `weanedHead`, `daysSinceBirth` and `avgWeightKg` per herd into the observation (today only the premium total is published, `observation.ts:2606-2660`), so the list can say `saleable` without re-deriving the engine gate.
- Expose the species-to-product mapping and the weaning minimums (`livestock-growth.ts:255-350`) as a typed slice: product name, grade band, min age, min weight and whether a catalog row exists.
- Make the weaned product the default for young stock in `process_livestock`, or require an explicit product (`animal-care.ts:1188-1192`).
- Return a `netCents` alias plus the grade, weight, species label and pickup day in the processing result (`markets.ts:1953-2015`) so the ticket and its reconciliation work.
- A retained-replacement flag would need a persisted herd or animal field; none exists today.
- Add a per-species maximum to the guided head-count field from the published herd head.

## Accessibility

- Keyboard path: young-stock row -> product card -> animal checkboxes -> Review -> Confirm -> ticket; Escape closes with a discard guard and returns focus to the product card.
- Species badges use icon plus the spelled-out species; colour is never the only carrier, and the no-market card is announced as a status, not a disabled button.
- At 360 px the table collapses to stacked rows (species, tag, weight, grade, status), the no-market card keeps two 44 px buttons, and there is no horizontal overflow.
- Weights show lb and kg; money shows per head and total with tabular figures.
- Reduced motion removes the calf icon animation; the ticket is static.
- Axe reports no serious or critical violations with the sale dialog open; the species badge's accessible name is the spelled-out species.

## Player mental model and learnability

- **Prerequisites:** the student owns breeding animals, knows young stock becomes saleable at weaning, and can read a herd list.
- **Likely misconception:** every young animal sells as one generic product. Each species maps to its own product, grade and buyer - and some species have no market yet.
- **First success:** sell a beef calf from the young-stock list and read a ticket that names the species.
- **Teaching order:** young-stock list -> product card -> selecting animals -> grade multiplier -> the no-market state -> keeping a replacement.
- **Safe practice:** one species (beef calf) with a guided sale; the no-market state is a full card with real alternatives, not a dead end.

## Usability risks

- **Selling the wrong species** - prevention: the sale sheet title names the species and only that species is selectable; recovery: a failed sale leaves the herd unchanged and names the attempted species (`markets.ts:1489-1500`).
- **A silent no-op for an unsupported product** - prevention: the no-market card says so plainly with alternatives; recovery: `See pig enterprise` and `Keep`.
- **Missing the grade multiplier** - prevention: the multiplier row sits in the review beside the grade band; recovery: the warning `Grade B reduces the quote by X%`.
- **Selling a retained replacement by accident** - prevention: retained animals are marked in the list; recovery: `Sell anyway?` with a warning.
- **Trust risk - the payout read as cash already in the bank** - prevention: the review and ticket say `Receivable, collected on pickup day N`; recovery: the scheduled item and pickup day are linked.
- **Trust risk - a no-market species shown as a zero quote** - prevention: `no market yet` in words with no placeholder; recovery: raise to weight or keep for breeding from the same card.
- **The species label typed instead of picked** - prevention: a species picker limited to the selected herd; recovery: the validation names the actual species (`markets.ts:1489-1500`).

## Emotional experience and pacing

- **Before:** the satisfaction of a herd growing.
- **During:** a simple selection flow with the grade shown, not hidden.
- **After:** a clean sale with the species on the ticket; an honest "not yet" when there is no market.
- **Peak and ending:** the settlement ticket is the peak; next-batch planning (keep or sell) is the ending. Remove confusion: species is never ambiguous.

## Juice and feedback moments

- **Product lookup** (level 1): the product card resolves the species to a name, grade and quote - or an honest unavailable state; reduced motion: same; sound: none.
- **Grade multiplier row** (level 1): the multiplier shifts the quote live as animals are selected; reduced motion: numeric change; sound: none.
- **Sale confirm** (level 2): the selected animals leave the correct cohort with the ticket; reduced motion: list update; sound: none.
- **Settlement ticket** (level 3, milestone): the ticket prints with species, head count, weight, net and pickup day; reduced motion: static ticket; sound: a calf call, opt-in.

## Open questions

- Does naming the species in the title prevent mismatched sales?
- Is a no-market card better learned early or after hope for a sale?
- Do grade multipliers teach quality, or do they need a comparison lot?

## Acceptance criteria

- [ ] A student can sell a beef calf from the herd screen without JSON or a tool name.
- [ ] A student can complete the core task without reading a raw tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each species is clearly named in the sale sheet and on the ticket.
- [ ] A species with no product shows an honest unavailable state and an alternative.
- [ ] The grade multiplier is visible and changes the quote.
- [ ] Only animals of the chosen species leave their cohort.
- [ ] The settlement ticket reconciles to the preview.
- [ ] A failed sale leaves the herd unchanged and explains why.
- [ ] The head count is whole-numbered, bounded by the saleable animals of the species, unit-labelled and defaulted.
- [ ] A species with no product shows `no market yet` and never a zero or placeholder price.
- [ ] A test names the species mapping: a sale for one species never removes or pays animals of another species.

## Core dependencies (out of scope)

- Catalog product rows per species, including any piglet product, are catalog work; the UX must handle both present and missing rows (`livestock-growth.ts:269-284`).
- Species mapping, grade multipliers and live-animal weights come from the livestock engine (`markets.ts:1650-1724`).
- Buyer demand for young stock comes from the market engine.
- Breeding and weaning ages come from the herd model (`livestock-growth.ts:255-350`).
