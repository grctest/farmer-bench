# Mineral mixes and species safety - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-11-mineral-mix-species-safety.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the animals desk already publishes an honest read-only copper projection with species sensitivity, dose against the toxic threshold, withdrawal and a sale gate, and the engine models dose-dependent sheep poisoning, but there is no trough dialog that stops the wrong bucket, no explained copper warning before feeding, no recovery card, and the expert form's only override is a raw boolean.

## What the prompt asks for

- Present the two minerals with species badges and copper content in plain language.
- Refuse the dangerous pairing by default: cattle mineral for sheep is a species mismatch, not a silent feed.
- If an override exists, make it explicit and show the copper toxicity risk and the withdrawal consequence before it is confirmed.
- Make toxicity visible: copper level, herd health and a 28-day withdrawal countdown that blocks sales.
- Offer a clear recovery path - the sheep-correct mineral - without charging the toxicity twice.
- Guided Farm: a `Minerals` card in the feed barn, a species badge on each product, a `Copper warning` dialog at the trough, a withdrawal badge on the sheep group and a `Sale blocked` line in the sale dialog.
- Manual: `Buy feed` / `Feed herd`, a mineral selector with species scope, and a health panel with copper level and withdrawal.
- AI cockpit: a herd-health trace with the mineral chosen, the species check and the withdrawal created.
- Feedback: species match, copper dose against the limit, health effect and withdrawal days before feeding; one expense and one lot consumed; a named cause after a mismatch; a recovery without a second charge.
- Honesty: an unmeasured copper level says `not measured`, never zero or a safe mid-gauge; the copper limit is a published number.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Species badge on the herd | yes | yes | no | Species badge in the Mineral safety header (`animals-desk.tsx:800-806`) plus a copper-sensitive badge (`:807-820`) |
| Copper content on the product | partial | partial | no | `Cattle mineral copper 160 mg/kg` row when published (`animals-desk.tsx:756-762`); the shop feed rows show only name, price and stock (`shop-dialog.tsx:541-575`) |
| Copper level, dose and limit | yes | yes | no | Band, dose mg/head, toxic threshold, margin rows (`animals-desk.tsx:724-755`) parsed from the projection (`herd-plan.ts:1352-1450`) |
| Species mismatch refused by default | partial | partial | no | `feed` refuses `COPPER_TOXICITY` unless `allowHazard` is true (`registry-livestock.ts:706-744`); the `minerals` action books the poisoning instead of refusing (`registry-livestock-followups.ts:745-800`) |
| Explained warning before feeding | no | no | no | No copper dialog in the action form; the panel is read-only after the fact (`animals-desk.tsx:704-860`) |
| Explicit override with reason | no | partial | no | Only the raw `allowHazard` boolean in the generated form; no reason field, no secondary confirm |
| Withdrawal countdown | yes | yes | no | Withdrawal badge, days left and until-day on the herd (`animals-desk.tsx:809-830`), treatment clocks (`:867`, `:2146-2147`) and dairy rows (`dairy-desk.tsx:64-80, 269-275`) |
| Sale block with end date | yes | yes | no | Sale gate rows with status, detail and days remaining (`sale-gate-banner.tsx:35-90`), fed by `copper.saleGate` (`animals-desk.tsx:831-846`) |
| Recovery path without a second charge | no | no | no | No recovery card; the panel only prints a raw `Use instead` product id (`animals-desk.tsx:763-772`) |
| Unmeasured copper reads `not measured` | no | no | no | Absent values are simply omitted from the row list (`herd-plan.ts:1352-1450`); the panel falls back to a generic NotPublished block (`animals-desk.tsx:822-827`) |
| Dry-run copper assessment | no | partial | no | `assess_copper_risk` and `assess_mineral_status` exist as read tools (`w3-read-tools.ts:493-600`) but have no guided action or desk surface |
| AI trace of species check | no | no | partial | Cockpit is a job runner (`AIScreen.tsx:895`); the trace names tool calls and codes only (`decision-trace-panel.tsx:40-160`) |

Legend: yes = the flow exists end to end in that mode; partial = some evidence or a generic form exists but the flow is incomplete; no = not present.

## Gaps

- No trough dialog: the species check, copper dose against the limit and withdrawal consequence are not shown at the moment of feeding; the only pre-feed safety is the expert form's raw args (`action-catalog.ts:388-396`).
- No explained `Copper warning` panel with `Use sheep mineral` as the primary action; the mismatch is either an engine refusal code or a committed poisoning (`registry-livestock.ts:706-744`, `registry-livestock-followups.ts:745-800`).
- The two mineral paths disagree: `feed` refuses by default, while `minerals` commits the toxic dose. A player cannot predict which happens.
- The override is a bare `allowHazard` checkbox with no typed reason and no risk summary; the prompt asks for a secondary confirm.
- The recommended product is printed as a raw id (`animals-desk.tsx:763-772`), violating the no-id rule and unreadable without the catalog.
- No recovery card and no guarantee of no second charge: the panel is read-only and says no mineral lot is consumed here (`animals-desk.tsx:856-860`).
- An unmeasured copper level is omitted rather than shown as `not measured`; a `none` band could read as safe (`herd-plan.ts:1352-1450`).
- The species badge is only in the herd panel, not on the product cards in the shop, so the wrong bucket looks like any feed (`shop-dialog.tsx:541-575`).
- No guided mineral action in the catalog; the player must use the general feed form.
- The dry-run copper tools (`assess_copper_risk`, `assess_mineral_status`) are not surfaced anywhere in the dashboard (`w3-read-tools.ts:493-600`).
- No tutorial covers species-safe feeding; objectives stop at a generic tend action (`tutorial.ts:100-172`).

## Proposed UX

- Add a `Minerals` card to the feed barn: two product rows with species badges (`Cattle`, `Sheep`), copper content, price and `Feed`. Badges are text, and the sheep row says `copper-free`.
- Build a trough dialog: group picker (species, head, current band), product picker, amount stepper defaulted to the label dose, and a safety block that is read-only until it reads `Safe for sheep` or `Not for sheep - copper`.
- On a mismatch, open a full-width warning panel: `Cattle mineral can poison sheep. Sheep need very little copper.` with the limit, the dose, and `Use sheep mineral` as the primary button; any override sits behind a secondary confirm with a typed reason.
- Show the copper projection in the dialog before feeding: band word, dose mg/head against the limit, expected health effect and withdrawal days - all from the existing projection (`animals-desk.tsx:724-780`).
- After a toxic dose, show a recovery card on the herd: `Feed sheep mineral to correct the deficiency` with the expected effect and the note that the existing withdrawal keeps running without a second charge.
- Render an unmeasured level as `Copper not measured` with `Request a test` rather than hiding the row; never draw a safe mid-gauge.
- Put species badges on shop mineral rows and filter the feed picker by the selected group's species scope (`feed.json:69-105`).
- Surface `assess_copper_risk` as a `Check before feeding` button in the trough dialog.
- Add a `Safe feeding` objective and a three-step tutorial: read the badge, feed the right mineral, handle a withdrawal before selling.
- In the AI cockpit, extend the herd trace row with the product, species check result and withdrawal created.

## Data and server needs

- The mineral copper projection already rides the herd observation (`herd-plan.ts:1352-1450`); the trough dialog needs the same fields pre-feed plus the product's copper content and species scope.
- A dry-run call path to `assess_copper_risk` from the dialog (`w3-read-tools.ts:544-600`).
- A consistent engine rule for the mismatch across `feed` and `minerals`, or a published field saying which path refuses (`registry-livestock.ts:706-744`, `registry-livestock-followups.ts:745-800`).
- An override argument with a reason that the engine records, replacing the bare `allowHazard`.
- The withdrawal end date and sale-gate code in the sale dialog for sheep and dairy.

## Accessibility

- Species is a text badge, not a colour; copper is a number with a unit and a word (`animals-desk.tsx:800-820`).
- The warning dialog traps focus on the safe choice and returns it to the trough.
- Withdrawal is days remaining plus a date (`animals-desk.tsx:809-818`).
- The mineral table has headers and readable prices; the gauge is static under reduced motion.
- At 360 px the trough dialog, warning and recovery card stack in one column with no horizontal overflow; the safe-choice button and the override keep 44 px targets.
- Axe is clean with the warning open; the warning is announced as an alert, the species badge is in the product's accessible name, and `Use sheep mineral` matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows species have different needs and that a sale needs healthy animals.
- **Likely misconception:** minerals are generic - a bucket is a bucket. The species badge and copper line must be on every product card, and the trough must check the group before feeding.
- **First success:** feed sheep mineral to a sheep group and see `Safe for sheep` with the dose and no withdrawal.
- **Teaching order:** read the species badge, feed the right mineral, meet the copper warning, handle the withdrawal before selling.
- **Safe practice:** the trough's safety block is read-only until it reads safe or mismatch, and the dry-run check costs nothing.

## Usability risks

- **Feeding cattle mineral to sheep** - prevention: the mismatch is refused by default with the safe choice primary; recovery: `Choose sheep mineral` resolves the deficiency without a second charge.
- **Trying to sell during withdrawal** - prevention: the sale dialog shows the block and the end date; recovery: the herd card and sale block both show days remaining so another group can be chosen.
- **Feeding more copper to an already toxic group** - prevention: the health card shows copper high and warns `do not feed more`; recovery: the recovery card offers sheep mineral and continues the countdown.
- **The override one tap from the dangerous feed** - prevention: the mismatch refuses by default and the override needs a typed reason; recovery: cancelling returns to the safe feed with the group untouched.
- **Trust risk: an unmeasured copper level read as fine** - prevention: `not measured` with a test request, never a mid-gauge; recovery: the gauge fills only with a sourced value.

## Emotional experience and pacing

- **Before:** a near-miss - the wrong bucket in hand.
- **During:** a firm, explained stop, then a careful recovery.
- **After:** relief that the herd is safe, or an honest consequence with a path back.
- **Peak and ending:** the copper warning dialog is the peak; the sale unblocking at the end of the withdrawal is the ending.
- **Feeling to remove:** the dread of an unexplained refusal code.

## Juice and feedback moments

- **Copper warning** (level 1): a full-width panel stating the risk with the safe action first; reduced motion: same; sound: none.
- **Withdrawal countdown** (level 1): days and an end date on the herd card and in the sale dialog; reduced motion: same; sound: none.
- **Recovery fed** (level 2): the deficiency gauge moves toward normal while the existing withdrawal keeps running; reduced motion: instant gauge; sound: none.

## Open questions

- Should the override exist at all, and if it does, what evidence should it require?
- Is a 28-day withdrawal teachable in days, or does a calendar view make it stick?
- Does the copper gauge need symptom text, or is the word plus the limit enough?

## Acceptance criteria

- [ ] A student can explain why sheep cannot have cattle mineral.
- [ ] The species mismatch is refused or clearly warned before any feed is consumed, consistently across paths.
- [ ] Toxicity produces a visible health effect and a withdrawal that blocks sales.
- [ ] The withdrawal countdown is visible on both the herd and the sale dialog.
- [ ] Sheep mineral recovers the deficiency without a second toxicity charge.
- [ ] Rejections are specific and non-destructive.
- [ ] No raw tool name, JSON, product or group id appears on the mineral surface; groups and products are chosen by name with species and copper content.
- [ ] The dose is bounded, unit-labelled and defaulted, and an unmeasured copper level reads `not measured`, never zero or a safe mid-gauge.
- [ ] The trough dialog shows species match, copper against the limit, health effect and withdrawal days before feeding, and a safe feed ends in a receipt.
- [ ] The mismatch refuses by default with the safe choice primary and any override behind a reasoned confirm; a test names that path.
- [ ] At 360 px the warning dialog has no horizontal overflow, targets are 44 px, and axe is clean with it open.

## Core dependencies (out of scope)

- The copper composition, toxicity model, withdrawal days and sale gate are engine-owned (`livestock-nutrition.ts`).
- Whether an override is allowed at all, and what it requires, is an engine rule; the UI must not invent a vet stamp the engine does not check.
- Mineral SKU composition is catalog data (`feed.json:69-105`).
