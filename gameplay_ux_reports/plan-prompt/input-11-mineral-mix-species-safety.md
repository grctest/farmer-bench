# Mineral mixes and species safety - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-11-mineral-mix-species-safety.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Needs core work** - the engine models the copper trap for sheep, a 28-day withdrawal and a sale gate, and the dashboard shows withdrawal clocks and sale blocks, but there is no mineral feeding surface, no species badge on any product, no copper readout and no warning dialog; a student can only reach the dangerous action through a raw tool form.

## What the prompt asks for

- Present the two minerals with species badges and copper content in plain language.
- Refuse the dangerous pairing by default: cattle mineral for sheep is a species mismatch, not a silent feed.
- If an override exists, make it explicit and show the copper toxicity risk and withdrawal consequence before confirmation.
- Make toxicity visible: copper level, herd health and a 28-day withdrawal countdown that blocks sales.
- Offer a clear recovery path - the sheep-correct mineral - without charging the toxicity twice.
- Guided Farm: `Minerals` card in the feed barn, species badge per product, `Copper warning` dialog at the trough, withdrawal badge on the sheep group, `Sale blocked` line in the sale dialog.
- Manual: `More tools` -> `Livestock` -> `Buy feed` / `Feed herd`, mineral selector with species scope, health panel with copper level and withdrawal.
- AI cockpit: a herd-health trace with the mineral chosen, the species check and the withdrawal it created.
- Warnings: `This is cattle mineral - not for sheep`, `Withdrawal active - sale blocked`, `Copper already high - do not feed more`.
- Refusals: mismatch, sale blocked with days and end date, no inventory, already toxic - none consume a lot or post a cost.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two minerals with species badges and copper lines | no | no | no | Products exist (`feed.json:69-100`); the Shop lists name/category/id only (`shop-dialog.tsx:158-183`); the species badge appears only on the herd card (`animals-desk.tsx:947`) |
| Refuse cattle mineral for sheep by default | no | partial | no | Engine accepts the dose and poisons: `mineralsFollowup` takes either bag (`registry-livestock-followups.ts:679-750`); sheep's forbidden list is `mineral-mix` (`livestock-ration.ts:58-96`) |
| Explicit override with risk and withdrawal shown | no | partial | no | The raw `manage_livestock action=minerals` form is the only path; `assess_copper_risk` exists as a read tool (`w3-read-tools.ts:541-600`) but no surface calls it |
| Copper level on the herd | no | no | no | `mineral.copperBand` is declared on the observation type (`observe.ts:1318-1320`) but not projected (`observe-views.ts:3427-3760`) |
| 28-day withdrawal countdown | partial | partial | no | Withdrawal clocks from herd state (`herd-plan.ts:281-329`; `animals-desk.tsx:711-744`); dairy desk withdrawal text (`dairy-desk.tsx:60-77, 197-203`); no end date, and ticks are shown as ticks |
| Sale blocked in the sale flow | partial | partial | no | Sale block banner and action filtering (`animals-desk.tsx:730-744, 954-962`; `herd-plan.ts:625-651`); no calendar end date |
| Toxicity alert in the Inbox | partial | partial | no | `COPPER_RISK` alert fires only when a cattle mineral lot is in inventory and a sheep herd exists (`observe.ts:2975-3007, 3968`) |
| Recovery with sheep mineral, no second charge | no | no | no | Engine books one poisoning event (`livestock-nutrition.ts:751-880`); no recovery card or guidance |
| Explain why sheep cannot have copper | no | no | no | No glossary term for copper or mineral toxicity (`glossary.ts`); no copy anywhere |
| Crew and automation duty | partial | partial | no | Generic workforce chores; no mineral-specific duty or alert |
| AI herd-health trace | no | no | no | Trace groups tool names by domain (`decision-trace.ts:187-210`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- There is no `minerals` guided action: `action-catalog.ts` defines feed, water, treat, collect, breed and sale but not minerals, so the action is reachable only through the generic `manage_livestock` tool form or `All farm tools` (`registry-livestock.ts:3560-3595`; `tool-index-dialog.tsx:24-52`).
- The engine does not refuse the mismatch: `mineralsFollowup` books the cattle bag for sheep and applies copper poisoning with a `OK` code (`registry-livestock-followups.ts:679-740`; `livestock-nutrition.ts:751-880`). A UI refusal alone would be presentation, not settlement.
- Nothing shows copper: the herd copper band is declared but never emitted (`observe.ts:1318-1320`; `observe-views.ts:3427-3760`), and no component reads `assess_copper_risk` (`w3-read-tools.ts:541-600`).
- The withdrawal clock is a correct but cold list: `2 day(s)` or `3 tick(s)` with no end date and no "copper" cause (`herd-plan.ts:281-329`; `animals-desk.tsx:593-598`).
- The sale block names a reason and days remaining but not the end date, and the blocked action simply disappears from the herd card (`animals-desk.tsx:804, 954-962`).
- There is no trough, feed-barn minerals card or product shelf; minerals are just two rows in a flat feed product list.
- No species scope is shown per product, so a student cannot tell that one bag is for cattle and the other copper-free for sheep.
- The only copper warning is an Inbox alert that depends on holding cattle mineral, not on the act of feeding it; if the lot is consumed the alert disappears (`observe.ts:2975-3007`).
- No recovery card, no explanation of the 28 days and no "no second charge" guidance.
- No explanation of copper's species difference anywhere in copy or glossary.
- The AI cockpit cannot show the product, species check or withdrawal created.

## Proposed UX

- **Feed barn > Minerals card**: two cards - `Cattle mineral · for cattle · 160 mg Cu/kg · $2.00/kg` and `Sheep mineral · copper-free · $2.40/kg` - each with a text species badge, a copper line and `Feed`.
- **Trough dialog**: group picker (species shown), product, amount kg, and a read-only safety block: `Safe for sheep - copper-free product` or `Not for sheep - cattle mineral carries copper sheep cannot excrete`. Show the copper dose against the limit, the health effect and `Withdrawal 28 days if fed`.
- **Copper warning** (when a sheep group and cattle mineral are selected): a full-width panel - `Cattle mineral can poison sheep. Sheep need very little copper.` - with the copper limit, the dose, a 28-day withdrawal line, `Use sheep mineral` as the primary button, and the override behind a secondary `I understand - feed anyway` confirm that requires a reason.
- **Herd health card**: a copper gauge with a word band (`low · normal · high · severe`), symptoms text, and a withdrawal badge `Withdrawal · 18 of 28 days · until Day 210`.
- **Sale dialog**: `Cannot sell for 18 more days - copper withdrawal, until Day 210`, with `Choose another group`.
- **Recovery card**: `Feed sheep mineral to correct the deficiency` with the expected effect and `The existing withdrawal continues; no second toxicity charge`.
- **Inbox copper alert**: `Sheep H-2 may be given cattle mineral` with `Switch to sheep mineral` and `Assess the dose`.
- **Primary flow**: sheep card shows `Copper low` -> open minerals -> choose product -> safety block -> if cattle bag, warning with safe primary action -> feed correct mineral -> see gauge move and any withdrawal -> sell only after the countdown.

## Data and server needs

- Project herd mineral state (`deficiencyFlags`, `copperBand`, `inventoryKg`, `dailyNeedKg`) into the herd observation, matching the declared type (`observe.ts:1310-1323`).
- Call `assess_copper_risk` as a dry run in the trough dialog and show `band`, `doseMgPerHead`, `severity`, `recommendedProductId` and `provisional` (`livestock-nutrition.ts:648-672`; `w3-read-tools.ts:541-600`).
- Expose the withdrawal end date (`yearIndex`, `day`) from `copperWithdrawalUntilDay` (`livestock-nutrition.ts:674-690`) alongside the day count.
- Expose the sale-gate reason, days remaining and end date, including `attributionCapped` (`livestock-sale-gate.ts:485`).
- Surface product species scope and copper content from the catalog (`feed.json:69-100`) in `context.products` or a typed feed metadata block.
- Decide an engine rule for the mismatch: either refuse by default or accept an explicit `override` argument that the UI can gate on, so the UI and settlement agree (`registry-livestock-followups.ts:679-740`).
- For the AI trace, expose the mineral arguments and a one-line summary (`decision-trace.ts:97-138`).

## Accessibility

- Species is a text badge (`Sheep`), never colour; copper is a number with a unit and a word band.
- The warning dialog traps focus on the safe choice and returns focus to the trough on close.
- Withdrawal is shown as days remaining and a calendar date.
- Reduced motion keeps the copper gauge static (`global.css:216-230`).
- The mineral table has headers, readable prices and a caption.
- The copper gauge has a text value and band, and the symptoms are a sentence, not an icon.

## Player mental model and learnability

- **Prerequisites:** the student knows different species have different needs and that a sale needs healthy animals.
- **Likely misconception:** minerals are generic - a bucket is a bucket. The species badge and copper line must be on every product card, and the trough dialog must check the group before feeding.
- **First success:** feed sheep mineral to a sheep group and see `Safe for sheep` with the dose and no withdrawal.
- **Teaching order:** read the species badge -> feed the right mineral -> meet a copper warning -> handle a withdrawal before selling.
- **Safe practice:** the trough safety block is read-only until the player sees `Safe for sheep` or `Not for sheep - copper`.

## Usability risks

- **Feeding cattle mineral to sheep** - prevention: the mismatch is refused by default and the safe choice is the primary button; recovery: `Choose sheep mineral` resolves the deficiency without a second toxicity charge.
- **Trying to sell during withdrawal** - prevention: the sale dialog shows the block, days and end date; recovery: the herd card and sale block both show days remaining so another group can be chosen.
- **Feeding more copper to an already toxic group** - prevention: the health card shows copper high and warns `do not feed more`; recovery: the recovery card offers sheep mineral and continues the existing countdown.
- **Trust risk: the UI refuses but the engine accepts** - prevention: the refusal is an engine rule or an explicit override flag, and the dialog never claims a block the settlement does not enforce; recovery: if fed anyway, the health card and sale gate tell the same story as the ledger.

## Emotional experience and pacing

- **Before:** a near-miss - the wrong bucket in hand at the trough.
- **During:** a firm, explained stop, then a careful recovery.
- **After:** relief that the herd is safe, or an honest consequence with a path back.
- **Peak and ending:** the copper warning dialog is the peak; the sale unblocking at the end of the withdrawal is the ending. Remove the feeling that the game let it happen silently.

## Juice and feedback moments

- **Copper warning** (level 1, decision surface): a full-width panel stating the risk with the safe action first; reduced motion: same; sound: none.
- **Withdrawal countdown** (level 1): days and a date on the herd card and in the sale dialog; reduced motion: same; sound: none.
- **Recovery fed** (level 2): the deficiency gauge moves toward normal while the existing withdrawal keeps running; reduced motion: instant gauge; sound: none.

## Open questions

- Should the override exist at all, and if it does, what evidence should it require?
- Is a 28-day withdrawal teachable in days, or does a calendar view make it stick?
- Does the copper gauge need symptom text, or is the word plus the limit enough?
- Is a cattle-mineral bag ever useful on a mixed farm, or should the shop hide it unless a cattle herd exists?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why sheep cannot have cattle mineral.
- [ ] The species mismatch is refused or warned before any feed is consumed.
- [ ] Toxicity produces a visible health effect and a withdrawal that blocks sales.
- [ ] The withdrawal countdown is visible on both the herd and the sale dialog.
- [ ] The sheep mineral recovers the deficiency without a second toxicity charge.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The copper composition, toxicity model, withdrawal days and sale gate are engine-owned (`livestock-nutrition.ts:75-101, 524-620, 751-880`; `livestock-sale-gate.ts:485`).
- Whether an override is allowed at all, and what it requires, is an engine rule; the UI must not invent a vet stamp the engine does not check (`registry-livestock-followups.ts:679-740`).
- Mineral SKU composition is catalog data (`feed.json:69-100`).
- Projecting copper band and mineral status requires observer changes, not a new model (`observe.ts:1310-1323`).
