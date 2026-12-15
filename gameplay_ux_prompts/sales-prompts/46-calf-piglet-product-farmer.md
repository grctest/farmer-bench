# Young-stock product sales - gameplay UX prompt

> Adapted from `prompts/sales-prompts/46-calf-piglet-product-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Raise calves and piglets and sell them as the products buyers actually want - a beef calf, a feeder pig - with the right species on the ticket and the right money in the bank, and never a confusing silent no-op when a species has no market yet.

## Goals

- Make each young animal a product with a species, a grade and a buyer, not a generic "animal" blob.
- Show coverage honestly: if a species has no catalog product, say so and offer a real alternative instead of routing it to the wrong one.
- Let grade multipliers visibly change the quote for each species.
- Keep the sale simple: choose animals, preview, confirm, settle.
- Teach the cow-calf and farrow-to-feeder loops as separate, understandable enterprises.

## Where it appears

- **Guided Farm:** a "Young stock" card on the Herd screen listing saleable calves and piglets; a product card per species; suggestion cards ("Your calves are at weaning weight"); inbox settlement.
- **Manual:** Livestock > Young stock, and Market > Livestock products.
- **AI cockpit:** a young-stock view showing the model's product lookups, species mapping and sale results.

## Core loop

1. **Notice** young stock reaching a saleable age or weight.
2. **Open** the product card for a species: product name, grade, current quote.
3. **Select** animals to sell, with weight and grade.
4. **Preview** the quote: head count, weight, grade multiplier, gross and fees.
5. **Confirm** and see the animals leave the correct cohort.
6. **Read** the settlement ticket with the species named.
7. **Plan** the next batch - keep replacements or sell all.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View young stock | Herd screen | Species filter | Saleable animals with age, weight and grade |
| Look up product | Product card | Species | Product name, grade, quote or "no market yet" |
| Select animals | Sale dialog | Animal list, head count | Live weight and quote |
| Preview sale | Sale dialog | Buyer, head count | Gross, grade multiplier, fees, net |
| Confirm sale | Sale dialog | - | Animals removed from the correct cohort, cash posted |
| Keep as replacement | Animal card | - | Marks the animal as retained |

- The head count to sell is a bounded whole number (minimum 1, maximum the saleable animals of the chosen species, default all eligible) with the unit chip; the animal list shows tag, age, weight, grade and retained status with the reason under each unsaleable animal, and the species/product is a picker showing the product name, grade and quote or an honest "no market yet" - never a species or product id.
- The grade multiplier and price per cwt are read-only rows in the preview, so the player never types a price or a multiplier.

## Screens and panels

- **Young stock list:** columns for species (with icon and name), tag, age, weight, grade and status (saleable / too young / no market).
- **Product card:** the catalog product name, species badge, grade band, current buyer quote and a "what affects this price" line (weight, grade, season).
- **Sale dialog:** animal picks with weights, a grade multiplier row, quantity, a buyer line, fees and net; the species is stated in the title ("Sell beef calves").
- **No-market state:** "Piglets have no livestock product on the market yet. Raise them to market weight or keep them for breeding." - with actions "See pig enterprise" and "Keep".
- **Settlement ticket:** species, head count, total weight, grade, price per cwt, gross, fees, net.
- **Empty state:** "No young stock ready to sell. Calves become saleable at weaning."

## Feedback and consequences

- **Before commitment:** the species, grade multiplier and quote are on screen; a missing product shows no fake price.
- **After commitment:** journal line ("Sold 4 beef calves, 1,820 lb total, grade A, $X net") and herd changes for that species only.
- **Warnings:** "Your piglet cohort cannot be sold as beef calves", "Grade B reduces the quote by X%".
- **Never hide:** which species a sale will remove, or the fact that a product is unavailable.
- **In-dialog receipt:** the sale ends on a ticket stage inside the dialog - species, head count, total weight, grade, price per cwt, fees and net - with "Sell another" and "Done"; the ticket names the species and reconciles to the preview.
- **Deal visible before commitment:** the sale review shows the species, head count, total weight, grade multiplier, price per cwt, gross, fees and net in one block before Confirm; a species with no product shows "no market yet" in that block with no price placeholder, never a zero or a fake quote.

## Progression and unlocks

- **New player:** start with one species (beef calf) and a guided sale.
- **Mid game:** pigs, sheep or dairy-beef products; the grade multiplier becomes visible.
- **Later:** premium young-stock buyers, breed effects and forward sales of future calf crops.
- **AI cockpit:** the young-stock view unlocks after the player uses AI mode.

## Failure and recovery

- "Piglets are not a supported product yet. You can raise them or keep them." -> buttons as above.
- "These animals are below the minimum sale weight." -> "Keep growing" with the expected days.
- "This animal is retained as a replacement." -> "Sell anyway?" with a warning.
- "No buyer for grade B calves today." -> "Try the auction" or "Keep until next week".
- A failed sale leaves the herd unchanged and names the species that was attempted.

## Workers and automation

- Weaning and sorting appear as work orders; the crew panel shows who is assigned.
- AI mode: the cockpit shows the product lookup the model made and whether it mapped to the right species.

## Accessibility and comfort

- Keyboard path from the herd screen to the product card and sale dialog.
- Species are labeled with icon + text; never color alone.
- Weights show lb and kg; money shows per-head and total.
- The no-market state is a full card, not a dimmed button, so screen readers announce it.
- Reduced motion removes the calf icon animation.
- Keyboard path: the young-stock list rows, product card, animal checkboxes and the sale dialog's Confirm are reachable by Tab in order; Escape closes the sale dialog with a discard guard and returns focus to the product card.
- At 360 px the young-stock table collapses to stacked rows (species, tag, weight, grade, status), the no-market card keeps its two buttons at 44 px, and there is no horizontal overflow.
- Axe reports no serious or critical violations with the sale dialog open; the species badge's accessible name is the spelled-out species, and the no-market card is announced as a status, not a disabled button.

## Player mental model and learnability

- **Prerequisites:** the student owns breeding animals, knows young stock becomes saleable at weaning, and can read a herd list.
- **Likely misconception:** every young animal sells as one generic product. Each species maps to its own product, grade and buyer - and some species have no market yet.
- **First success:** sell a beef calf from the young-stock list and read a ticket that names the species.
- **Teaching order:** young-stock list, product card, selecting animals, grade multiplier, the no-market state, keeping a replacement.
- **Safe practice:** one species (beef calf) with a guided sale; the no-market state is a full card with real alternatives, not a dead end.

## Usability risks

- **Selling the wrong species** - prevention: the sale dialog title names the species ("Sell beef calves") and only that species is selectable; recovery: a failed sale leaves the herd unchanged and names the attempted species.
- **Hitting a silent no-op for an unsupported product** - prevention: the no-market card says so plainly with "Raise them to market weight or keep them for breeding"; recovery: "See pig enterprise" and "Keep" actions.
- **Missing the grade multiplier** - prevention: the multiplier row sits in the preview with the grade band; recovery: the warning "Grade B reduces the quote by X%".
- **Selling a retained replacement by accident** - prevention: retained animals are marked in the list; recovery: "Sell anyway?" with a warning.
- **A no-market species shown as a zero quote** - prevention: the product card says "no market yet" in words with real alternatives; recovery: "Raise to market weight" or "Keep for breeding" from the same card.
- **The grade multiplier invisible because the grade is uniform** - prevention: the row always appears with "grade A x1.00"; recovery: selecting a lower-grade animal shows the quote drop.
- **The wrong cohort shrinking after a sale** - prevention: the dialog title names the species and the preview states which cohort; recovery: the ticket names the species and the herd count for that species is shown before and after.
- **An animal below sale weight read as sellable** - prevention: the row's status says "too young - N days" and the checkbox is disabled with the reason; recovery: "Keep growing" shows the expected days.

## Emotional experience and pacing

- **Before:** the satisfaction of a herd growing.
- **During:** a simple selection flow with the grade shown, not hidden.
- **After:** a clean sale with the species on the ticket; an honest "not yet" when there is no market.
- **Peak and ending:** the settlement ticket is the peak; the next-batch planning (keep or sell) is the ending. Remove confusion: species is never ambiguous.

## Juice and feedback moments

- **Product lookup** (level 1): the product card resolves the species to a name, grade and quote - or an honest unavailable state; reduced motion: same; sound: none.
- **Grade multiplier row** (level 1): the multiplier shifts the quote live as animals are selected; reduced motion: numeric change; sound: none.
- **Sale confirm** (level 2): the selected animals leave the correct cohort with the ticket; reduced motion: list update; sound: none.
- **Settlement ticket** (level 3): the ticket prints with species, head count, weight and net; reduced motion: static ticket; sound: a calf call, opt-in.

## Open questions

- Does naming the species in the title prevent mismatched sales?
- Is a no-market card better learned early or after hope for a sale?
- Do grade multipliers teach quality, or do they need a comparison lot?

## Acceptance criteria

- [ ] A student can sell a beef calf from the herd screen without JSON or a tool name.
- [ ] Each species is clearly named in the sale dialog and on the ticket.
- [ ] A species with no product shows an honest unavailable state and an alternative.
- [ ] The grade multiplier is visible and changes the quote.
- [ ] Only animals of the chosen species leave their cohort.
- [ ] The settlement ticket reconciles to the preview.
- [ ] A failed sale leaves the herd unchanged and explains why.
- [ ] No raw tool name, JSON, species id or product id appears on the young-stock list, product card or ticket; species and products are spelled out.
- [ ] The head count is whole-numbered, bounded by the saleable animals of the species, unit-labelled and defaulted.
- [ ] A species with no product shows an honest "no market yet" state with alternatives, and never a zero or placeholder price.
- [ ] The sale review shows species, head count, weight, grade multiplier, price per cwt, fees and net before Confirm.
- [ ] The sale ends on an in-dialog ticket that names the species and reconciles to the preview.
- [ ] A test names the species mapping: a sale for one species never removes or pays animals of another species.

## Core dependencies (out of scope)

- Catalog product rows per species (including any piglet product) are catalog work; the UX must handle both present and missing rows.
- Species mapping, grade multipliers and live-animal weights come from the livestock engine.
- Buyer demand for young stock comes from the market engine.
- Breeding and weaning ages come from the herd model.
