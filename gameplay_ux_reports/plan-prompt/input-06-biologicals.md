# Biological seed treatments and inoculants - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-06-biologicals.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already prices both biologicals, tracks their 60/120-day windows, caps their stacking and raises a 30-day expiry alert, and the Amendments drawer lists them with duration bars, but the seed-treatment purchase path is an unexposed engine seam, there is no `Treat seed` planting step, no product-purpose cards and no reapplication flow, so the "quiet edge at planting" never reaches the player.

## What the prompt asks for

- Present seed treatment and mycorrhizal inoculant as two distinct products with distinct purpose, duration ($15/ac - 60 d; $26/ac - 120 d) and timing (at planting versus around establishment).
- Let the player apply them at the right moment, see the boost as temporary, and plan reapplication instead of expecting a permanent fix.
- Make stacking honest: active amendments, slots left and uptake factor against its cap before applying.
- Connect the boost to observable crop health and the harvest report.
- Guided Farm: a `Treat seed` step in the planting wizard, a `Biologicals` row in the field Amendments section, a `Root boost active` chip, and a `Plan reapplication` suggestion when the window runs out.
- Manual: `Apply soil amendment` with a product picker naming both products, plus a stacking panel.
- AI cockpit: an amendment timeline with the model's timing choice and the headroom it expected.
- Feedback: a pre-commit deal block with cost, duration, uptake now and after, slots after and planting-date fit; a receipt; an `Expired` state; a harvest comparison against the field's own history.
- Honesty: the uptake factor is an estimate of the boost, not a yield promise; the cap warning explains that extra slots stop helping.
- Failure states: no slots, cap reached, no inventory, seed treatment after submission - each specific and non-destructive.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two distinct product profiles | yes | yes | no | `mycorrhizal_inoculant` 120 d / 1.12 uptake and `seed_treatment` 60 d / 1.05 in `AMENDMENT_PROFILES` (`soil-amendments.ts:47-64`), both in the catalog (`soil_amendment.json:42-61`) |
| Product cards with purpose text | no | no | no | The drawer prints numbers only - uptake, water, N, lasts, $/ac (`crop-desk.tsx:592-686`); purpose lives in the prompt, not the UI |
| `Treat seed` step in the planting wizard | no | no | no | The crop season wizard has only `Field` and `Operation` steps (`crop-season-wizard.tsx:64-172`); plant's curated extras are variety, seed lot, population factor and depth (`action-fields.ts:317, 528-551`) |
| Seed treatment consumed at planting | partial | partial | no | The engine stamps a prepaid `seed_treatment` amendment when the planted seed lot carries `seedTreatment` (`crop-completion.ts:1245-1254`); no tool or screen ever sets that flag (only the type at `crop-completion.ts:105` and a unit test at `tests/unit/final-pest-inputs.test.ts:181`) |
| Apply inoculant from the field | yes | yes | no | `apply_soil_amendment` prefilled from the drawer (`crop-desk.tsx:501-504`, `action-catalog.ts:344-353`); amendment chosen from a product list (`entity-options.ts:299-324`) |
| Stacking meter (slots, uptake cap) | yes | no | no | `used of cap slots - uptake X of Y` (`crop-desk.tsx:512-524`) from the engine slice (`observe-alerts.ts:3702-3708`) |
| Active boosts list with duration | yes | no | no | Progress bar and `Day X of Y - N left` per record (`crop-desk.tsx:551-562`); `active`/`expired` badges (`crop-desk.tsx:544-546`) |
| `Root boost active` chip on the crop card | partial | no | no | Only the generic `Amended N active` field chip with "slow-release effects persist through the season" (`crop-plan.ts:353-364`) |
| Plan reapplication suggestion | no | no | no | `buildSuggestions` contains no amendment or expiry rule (`suggestions.ts:100-462`) |
| Expiry notice | partial | no | no | The engine emits a 30-day expiry alert (`soil-amendments.ts:379-430`), wired at `observe-views.ts:5102`, but it renders as a plain Journal row with no reapply action (`journal-panel.tsx:488-540`) |
| Harvest comparison against the field's own history | partial | no | no | Season recap shows amendment factors and an average yield, and says the causal share is not published (`season-recap.ts:465-509`) |
| Uptake factor labelled an estimate | no | no | no | The drawer shows `uptake 1.08 of 1.2` as a bare ratio (`crop-desk.tsx:516-522`); no estimate wording |
| AI timing choice and headroom | no | no | partial | The cockpit is a job runner (`AIScreen.tsx:895`) and the trace names tool calls only (`decision-trace-panel.tsx:40-160`) |

Legend: yes = the flow exists end to end in that mode; partial = some evidence or a generic form exists but the flow is incomplete; no = not present.

## Gaps

- The seed-treatment loop is closed only in the engine: `recordPrepaidAmendment` consumes a `seedTreatment` flag on a seed lot (`crop-completion.ts:1245-1254`), but nothing in the catalog, tools or dashboard can buy or set a treated lot, so a player can never trigger it.
- The planting wizard is a field/operation chooser, not the prompt's step wizard; there is no optional `Treat seed` checkbox, no price added to the order summary and no "treated seed cannot be untreated" notice (`crop-season-wizard.tsx:64-172`).
- The two products appear as anonymous rows in a seven-column table; nothing separates the 60-day early-season treatment from the 120-day root partner by timing or purpose (`crop-desk.tsx:592-686`).
- No `Root boost active` chip: the field chip aggregates every amendment into `Amended N active`, so a seed treatment and an inoculant look the same (`crop-plan.ts:353-364`).
- No reapplication suggestion or one-action reorder; the expiry alert names the amendment id and expiry days but offers no `Plan reapplication` (`soil-amendments.ts:418-426`, `suggestions.ts:100-462`).
- The apply form has no cost, duration, uptake-before/after, slots-after or planting-date fit; the generic dry run lists changed sections only (`action-dialog.tsx:457-510`).
- The uptake factor is not labelled an estimate, and the cap warning only appears after the fact as an over-application penalty (`crop-desk.tsx:563-568`).
- The product picker prints `${name} (${id})` (`entity-options.ts:299-324`), exposing ids such as `mycorrhizal_inoculant` on a player surface.
- There is no `Expired` state on the field card and no last-product/expired-day memory, so an empty active list can read as "no boost applied" (`herd-plan.ts`-style history is absent for amendments).
- No tutorial covers biologicals; objectives stop at plant/tend/harvest/sell (`tutorial.ts:100-172`).

## Proposed UX

- Add a third planting-wizard step, `Treat seed`, shown only when a seed lot with treatment stock is selected: a checkbox `Treat this seed lot - $15/ac`, the line added to the order summary, and the irreversible notice. Skipping stays one click.
- If the engine cannot yet sell treated lots, keep the step hidden and show `Seed treatment is not sold yet` in the drawer rather than a dead checkbox - do not fake the flow.
- Replace the anonymous product rows with two compact cards above the table: name, purpose sentence, `$X/ac`, `Lasts N days`, uptake, and a `Choose` button. The table stays below for comparison.
- Chip per product on the field card: `Inoculant - 90 d left` / `Seed treatment - expired 4 d ago`, with the aggregate `Amended N active` kept as a secondary count (`crop-plan.ts:353-364`).
- Turn the expiry Journal row into an actionable card using the existing enabling tool: `Inoculant on Field 2 expires in 10 days - reapply before the dry spell?` with `Reapply` (prefilled) and `Dismiss`.
- In the apply dialog, show the deal block before Review: cost (acres x $/ac), duration, uptake now -> after against 1.20, slots after, and `Planting window: open - fits` or `late`. Label the uptake line `estimated boost, not a yield promise`.
- Add an `Expired` record state to the drawer row with the last product and expiry day, so an empty list is never ambiguous (`crop-desk.tsx:538-588`).
- Add a `Healthy roots` objective and a two-step tutorial: read the cards, treat or inoculate, watch the bar, reapply.
- In the AI cockpit, extend the trace row with the product, day and uptake headroom from the tool arguments.

## Data and server needs

- A purchase or ordering path that sets `seedTreatment` on a seed lot (catalog seed product field or an input-market option); today only the engine type exists (`crop-completion.ts:105`).
- The plant tool must accept the treatment choice or read it from the lot; the wizard needs the lot's treatment flag in the seed desk slice (`input-plan.ts:1039-1120`).
- `amendmentProfile` already publishes records, slots, caps, uptake, water and N (`observe-alerts.ts:3664-3726`); the cards add only names and purposes from the same catalog rows.
- A preview for `apply_soil_amendment` returning cost, slots after and uptake after before commit (`action-dialog.tsx:457-510` today).
- A planting-window fit field (open/closed, days left) from the crop calendar for the deal block.
- Per-product expiry alerts already exist generically (`soil-amendments.ts:379-430`); an action link needs the enabling tool surfaced as a button in the Journal.

## Accessibility

- Product cards are distinguished by name and purpose text, never colour or icon; the table keeps `<th scope>` headers (`crop-desk.tsx:598-640`).
- Durations are days plus a bar; the uptake meter carries `1.08 of 1.20` as its accessible value (`crop-desk.tsx:516-522`).
- The planting step is keyboard-reachable, included in the order summary, and the checkbox's irreversible notice is programmatically associated, not a tooltip.
- The long active list is sortable by expiry and announces the sort change.
- Reduced motion: bars are static per tick.
- At 360 px the cards, stacking meter and wizard step stack in one column with no horizontal overflow; the quantity stepper keeps 44 px targets; axe is clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student is at the planting step and knows amendments cost money and last a while.
- **Likely misconception:** the two products are interchangeable. The cards must separate "with the seed, early season, 60 days" from "around the roots, 120 days" by timing and purpose, not by price alone.
- **First success:** treat one seed lot at planting and see `Seed treatment - 60 d` on the field card the same day.
- **Teaching order:** read both cards, check headroom, treat seed, watch the bar shrink, reapply from the expiry card.
- **Safe practice:** the planting step is optional and skippable, and the drawer's comparison changes nothing until Apply is confirmed.

## Usability risks

- **Treating seed after the order is submitted** - prevention: the treatment is a wizard step before submission; recovery: the error returns to that step with the lot intact.
- **Not noticing the uptake cap** - prevention: the deal block shows the factor after applying against 1.20; recovery: the warning explains that slots are added but uptake is not.
- **Expiry slipping past a stress period** - prevention: the expiry card names the field and the coming dry spell; recovery: `Reapply` prefills the order.
- **The treatment checkbox read as reversible** - prevention: the step says treated seed cannot be untreated and the summary adds the price; recovery: the planting order can be cancelled whole before it runs.
- **An empty boost list read as "nothing applied"** - prevention: `none applied` is distinct from `expired`, with the last product and day; recovery: the drawer history shows what was applied and when it lapsed.
- **Trust risk: uptake read as yield** - prevention: the estimate label and the harvest comparison; recovery: the recap explains the gap instead of promising a boost.

## Emotional experience and pacing

- **Before:** a small, hopeful choice before planting - the seed is in hand.
- **During:** quick comparison, one checkbox, and the summary price.
- **After:** reassurance as the bar stays visible on the field.
- **Peak and ending:** the emerged stand is the peak; the harvest comparison against the field's own history is the ending.
- **Feeling to remove:** the fear that the boost quietly vanished.

## Juice and feedback moments

- **Seed treated** (level 2): the chip appears and the planting summary adds the price; reduced motion: instant chip and number; sound: none.
- **Boost expires** (level 1): the chip turns `Expired` and the Journal card appears; reduced motion: same; sound: none.
- **Reapplied** (level 2): the duration bar refills and the uptake value updates; reduced motion: instant bar; sound: none.

## Open questions

- Should seed treatment be shown in the seed cost or as its own line in the planting summary?
- Do students understand "uptake factor" better as a percentage or as a yield hint?
- Which product should the wizard recommend first, and should it recommend at all?

## Acceptance criteria

- [ ] A student can explain the difference between the seed treatment and the inoculant.
- [ ] The stacking meter shows slots and the uptake cap before applying.
- [ ] Active boosts are visible on the field and expire with a notice.
- [ ] Reapplication is one action from the expiry notice.
- [ ] Cash and inventory move exactly once.
- [ ] Rejections are specific and non-destructive, and the form keeps its values.
- [ ] No raw product id appears on the biologicals surface; products are chosen by name with price, duration and purpose.
- [ ] Quantity is bounded, unit-labelled and defaulted, and the uptake factor is labelled an estimate, not a yield promise.
- [ ] The deal block shows cost, duration, uptake now and after, slots after and planting-date fit together, and applying ends in a receipt.
- [ ] The seed-treatment step states it is irreversible and the price appears in the order summary before submission; a test names that.
- [ ] At 360 px the dialog has no horizontal overflow, targets are 44 px, and axe is clean with it open.

## Core dependencies (out of scope)

- The amendment profiles, effect sizes, durations, stacking caps and uptake maths are engine-owned (`soil-amendments.ts`).
- Selling treated seed lots and stamping `seedTreatment` at purchase is an engine/catalog seam that does not exist yet (`crop-completion.ts:105,1245-1254`).
- Whether seed treatment is priced in the seed order or as its own ledger line is an engine decision; the UI must show the number the engine charges.
- The 60- and 120-day durations and their persistence across the year boundary are engine state.
