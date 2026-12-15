# Sheep flock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-05-sheep.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the flock has a Wool tab with clip grade, fleece age, copper band and fly risk plus a read-only mineral safety panel, but the copper guard is post-hoc, the shear verb is off the tab, and FAMACHA and lambing have no surface.

## What the prompt asks for

- Teach the sheep-specific hazards with real consequences: cattle mineral is toxic to sheep, a full fleece raises flystrike risk, parasites need a plan.
- Make the annual shearing a highlight: one clip per year, grade A wool, a visible payday and a second-shear refusal.
- Run the breeding and lambing rhythm with a 147-day gestation and a lamb crop.
- Keep economics legible: lamb by grade, wool by grade, cull ewes.
- Reward good pasture and paddock rest over continuous grazing.
- A Sheep card on the map, a Flock detail screen, a mineral-safety alert and shearing/lambing suggestions.
- Grazing, Feed, Health, Wool, Breeding, Sell and History tabs; the mineral control as the centrepiece with a copper warning, death toll and vet cost before confirm.
- A wool tab with fleece age, last shear year, expected clip and grade, a Shear now action with heat relief, and a blocked second shear.
- A copper-toxicity card with the 28-day withdrawal and a persistent multi-day state.
- A shearing receipt with heads shorn, kg, grade, price per lb and "View wool lots".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy 8-80 sheep at a published price | partial | yes | yes | `buy-livestock` `action-catalog.ts:380-386`; head min 1 default 1 `action-fields.ts:577-585`; price lines `action-summary.ts:227-272` |
| Sheep card with fleece, strike, lambing | partial | n/a | n/a | herd tile shows head, health band, species `farm-board.tsx:205-291`; alerts cover heat/bedding/withdrawal only 197-203 |
| Flock detail screen with sheep tabs | yes | yes | partial | `HerdPage` `animals-desk.tsx:1780-2033`; sheep tabs `herd-plan.ts:1072-1088` |
| Header: BCS, fleece, strike risk, lambing | partial | partial | no | species header copper/fly/condition `herd-plan.ts:1878-1888`; Wool tab `animals-desk.tsx:1156-1238` |
| Feed hay and mineral | yes | yes | partial | `RationCard` `animals-desk.tsx:464-563`; mineral is a product inside the feed call `registry-livestock.ts:554-640` |
| Mineral choice as a safe/danger two-option control | no | no | no | no dedicated mineral control; product field comes from `entity-options.ts:193`
| Copper warning before confirm | partial | partial | no | hazard refused after submit `registry-livestock.ts:728-747`; `MineralsPanel` is read-only `animals-desk.tsx:704-860` |
| Copper toxicity card with mortality, vet cost, 28-day withdrawal | partial | partial | partial | withdrawal and gate in `MineralsPanel` `animals-desk.tsx:809-846`; vet ledger `registry-livestock.ts:776-795`; no death-toll card |
| Drench and FAMACHA | partial | yes | partial | drench verbs `action-catalog.ts:602-610,1063-1071`; FAMACHA not published `animals-desk.tsx:1232-1235` |
| Scrapie tag | no | partial | partial | engine alias only `registry-livestock.ts:327-331`; not in the catalog |
| Shear once a year | partial | yes | partial | `husbandry-shear` `action-catalog.ts:611-620`; wool tab read-only `animals-desk.tsx:1156-1238` |
| Flystrike risk from heat and fleece | yes | yes | partial | fly risk row `animals-desk.tsx:1205-1211`; engine band `observe-views.ts:4341` |
| Breed ewe with gestation and lambing watch | partial | yes | partial | breed verb `action-catalog.ts:446-454`; gestation is engine-side; no lambing watch |
| Sell lamb, wool and cull ewe | partial | yes | partial | sale gate `herd-plan.ts:853-916`; linked quotes `animals-desk.tsx:2016-2020`; no wool lot card |
| Empty state with starter guidance | no | no | no | generic "No herds on the farm yet." `animals-desk.tsx:2945-2946` |

Legend: yes = the dashboard renders it end to end; partial = a value or shell exists but the player loop is incomplete; no = nothing reaches the screen.

## Gaps

- The copper guard is post-hoc. Feeding a cattle mix fails only at submit with `FEED_HAZARD_REFUSED` (`registry-livestock.ts:728-747`), and `allowHazard` is a raw boolean buried in "More arguments" (`action-dialog.tsx:623-692`), so a player can opt into poisoning with no warning dialog.
- `MineralsPanel` is read-only and prints `recommendedProductId` as a raw id (`animals-desk.tsx:759-769`). It shows withdrawal and the sale gate but no death-toll band or vet cost before the dose, though the engine computes both (`livestock-nutrition.ts:98,636-637,719-782`).
- FAMACHA has no surface: the wool panel says it is not published (`animals-desk.tsx:1232-1235`) even though the engine accepts a `famacha_score` alias (`livestock.ts:97`).
- The Wool tab has no Shear action and no blocked second-shear state; it only reads "taken this year"/"available" (`animals-desk.tsx:1179-1183`), while the shear verb lives elsewhere (`action-catalog.ts:611-620`).
- Scrapie tagging is an engine alias with no catalog verb or field (`registry-livestock.ts:327-331`).
- No lambing watch or lamb cards; breeding is a generic row and the 147-day gestation is only engine truth.
- No wool lot card, grade table or sale receipt; the Sell tab is a linked-record list.
- The empty state is generic and mentions no pasture, hay or sheep mineral.

## Proposed UX

- Sheep tile: "Sheep · 24 head · fleece 210 d · fly risk high" with a copper or lambing alert; one tile.
- Flock header: species label, head, BCS with a word band, fleece status (shorn/unshorn), heat and strike risk, lambing countdown.
- Feed tab: two mineral options as cards - "Sheep mineral (safe)" and "Cattle mineral mix - copper warning" - with the cattle card visually distinct, never the default, and the dangerous choice requiring an explicit "Feed anyway" after the consequence list.
- Copper dialog before confirm: exposed head, death-toll band, vet cost estimate and the 28-day sale block, then the button. Afterwards a persistent copper card with mortality, vet bill and withdrawal countdown.
- Wool tab: fleece age, last shear year, expected clip kg and grade, a "Shear now" primary button with the heat-relief benefit, and a blocked second-shear state that says "already shorn this year" and links to the existing wool lots.
- Health tab: FAMACHA rows or an honest "not measured - run a FEC" state, drench with resistance readout, lameness flags and the copper card.
- Breeding tab: ewe rows with eligibility, ram choice, expected lambing date and a lambing watch.
- Sell tab: lamb grade table, wool lot card and cull-ewe quote with reasons.
- Shearing receipt: heads shorn, kg, grade, price per lb, money lines and "View wool lots".
- Empty state: "No flock yet. A starter flock is 8-80 head; you will need pasture, hay and sheep mineral."

## Data and server needs

- Publish the copper pre-dose consequences (death-toll band, vet cost, withdrawal days) on the feed preview so the dialog can warn before `allowHazard`; the engine has the numbers (`livestock-nutrition.ts`).
- Publish the recommended mineral as a labelled product option, not an id, and expose the sheep-safe and cattle products as two named choices.
- Publish FAMACHA or a faecal egg count on the herd observation; the alias exists (`livestock.ts:97`).
- Publish the last shear date/year on the wool readout; `woolLastShearYearIndex` already exists engine-side (`observe-alerts.ts:4281`).
- Publish lambing due, days left, newborn and colostrum status for sheep (the colostrum projection is species-generic).
- Add `scrapie_tag` to the action catalog over the existing alias.
- Publish wool lot grade and price on the sale result so the wool card can settle.

## Accessibility

- The copper danger uses icon + text + pattern, never colour alone; both mineral options have accessible names matching their visible text.
- The mineral dialog is focus-trapped with the destructive choice never the focused default.
- Wool kg, prices and countdowns use tabular figures with units.
- Charts (fleece age, strike risk) have text alternatives.
- Reduced motion turns off the shearing animation (`global.css:216-236`).
- At 360 px the consequence list stacks without horizontal overflow; every control is 44 px on touch.
- Axe-clean with the copper dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows sheep give both meat and wool, and that a flock is bought, fed and bred.
- **Likely misconception:** all livestock minerals are interchangeable. Cattle mineral carries copper that can kill sheep, so the feed tab must treat the mineral choice as a safety decision, not a dropdown.
- **First success:** shear one flock, see the kg and grade on the shearing card, and sell the wool clip.
- **Teaching order:** pasture and mineral safety, drenching and health, annual shearing, breeding and lambing, then graded sales.
- **Safe practice:** the "Buy a flock -> Shear once -> Sell wool -> Lamb a ewe" chain, with the copper warning rehearsed before any real mineral choice.

## Usability risks

- **Feeding cattle mineral** - prevention: the copper warning with the possible death toll and vet cost appears before confirm; recovery: the copper card shows mortality, the vet bill and the 28-day withdrawal.
- **Attempting a second shear** - prevention: the wool tab shows the last shear year and blocks the action; recovery: "View wool lots" leads to the existing clip.
- **Guessing flystrike risk** - prevention: heat and fleece status feed a strike-risk banner; recovery: "Shear or provide relief" is one click.
- **Trusting the wool estimate** - prevention: the clip estimate is labelled an estimate until graded; recovery: the lot card shows the settled grade and price.
- **A dangerous default in the mineral picker** - prevention: sheep mineral is preselected and the cattle mix is never a default; recovery: if it changes, the copper warning still precedes confirm.
- **A raw product id in the safety panel** - prevention: render the product name; recovery: the id stays in a developer-only title.

## Emotional experience and pacing

- **Before:** the charm of a flock and a year of small jobs.
- **During:** vigilance - heat, fleece, parasites, lambs - with one sharp fear around the mineral choice.
- **After:** the shearing payday is a clean reward; a lambing loss or copper event is a hard, explained lesson.
- **Peak and ending:** shearing day is the peak; the wool lot sale is the ending. Copper death must feel preventable, never arbitrary.

## Juice and feedback moments

- **Shearing** (level 3): the fleece comes off in one pass and the kg rolls into a grade card; reduced motion: instant kg and grade; sound: soft clipper hum, opt-in.
- **Mineral warning** (level 1): the copper dialog holds focus with the death-toll text before confirm; reduced motion: same; sound: none.
- **Lambing** (level 2): a lamb card joins the flock with weight and BCS; reduced motion: static card; sound: none.
- **Wool clip sale** (level 2): the lot card stamps grade A and the price per lb posts; reduced motion: final values; sound: none.

## Open questions

- Is one annual shearing enough of a highlight to carry a year, or does the flock need a second seasonal beat?
- How graphic should the copper-toxicity consequence be for the intended student age?
- Do players learn the copper rule from the warning, or only after losing sheep once?

## Acceptance criteria

- [ ] A student can buy, feed, shear, breed and sell without reading JSON or a tool name.
- [ ] Feeding mineral, shearing and selling have a preview; the toxic mineral choice has a hard warning.
- [ ] Wool and lamb sales appear in the journal/inbox and are inspectable.
- [ ] The second shear in a year is refused with a clear reason.
- [ ] Copper toxicity shows mortality, vet cost and withdrawal as multi-day consequences.
- [ ] Flystrike risk rises with heat and a full fleece and falls after shearing.
- [ ] Ewe breeding eligibility states the age/BCS reason when blocked.
- [ ] Lamb, wool and cull-ewe sales show distinct grades and prices.
- [ ] Paddock rest is visible and continuous grazing has a cost.
- [ ] A failed action leaves the flock unchanged and names the next step.
- [ ] Every number (head, kg wool, BCS, days) is bounded, unit-labelled and defaulted; clip kg and lamb value are estimates until graded or sold.
- [ ] The mineral dialog states exposed head, death-toll band, vet cost and the 28-day withdrawal before "Feed anyway" can be pressed.
- [ ] Shearing and sales end on an in-dialog receipt and also appear in the journal/inbox.
- [ ] The copper event is a persistent multi-day card with mortality, vet bill and a withdrawal countdown, not a toast.
- [ ] A test would fail if the cattle-mineral choice stopped carrying its copper warning or if a second shear became possible.

## Core dependencies (out of scope)

- Copper toxicity thresholds, mortality, wool grades and growth curves are engine calibration.
- Lamb and wool prices and buyer grading are catalog/engine truth.
- Flystrike, parasite and heat probabilities come from engine disease and weather models.
- Shearing labour availability is a worker/contractor system detail.
