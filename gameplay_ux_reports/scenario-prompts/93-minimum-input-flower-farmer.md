# Minimum-input flower farmer (low-cost cut-stem min/max) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/93-minimum-input-flower-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the pieces of a frugal run exist (seed lots, direct planting, scouting with a pressure-versus-threshold readout, a cut labour charge with hours, a vase-life clock and an engine-settled flower sale), but the Frugal plan card, a recorded input skip, the stand stress trend, the hand-cut panel, the compare drawer and any no-cooler holding or sale path are missing; the engine actively refuses a flower cut, hold or sale without a serviceable cooler.

## What the prompt asks for

- See the cheapest eligible seed, the stand's quality state, which inputs can be skipped, and the next step's cost before buying anything.
- Establish cheaply: direct-seed instead of plugs, with the seed deposit, any short fill and the seed unit shown, and "no plugs" as a real path.
- Withhold inputs on purpose: skip spray and fertilizer, scout instead, and watch pest pressure, quality and heat stress actually respond, not just a log line.
- Cut by hand: owner hours, a real per-cut labour charge, fatigue and feasibility shown honestly.
- Grade lean: process lots with little or no postharvest line and see the grade those skipped inputs actually produced.
- Hold frugally: store stems without a cooler and see the real shelf life, with no hidden cooler requirement blocking a sale.
- Sell cheap and compare: sell lower-grade bunches through direct channels and put the realized margin beside a high-input baseline under the same seed.
- Every skip pairs its saved dollars with the risk accepted and the cost observed so far.
- No-cooler shelf life is a labelled value ("not tracked" when unknown, never 0), and no sale is blocked by a hidden cooler requirement.
- Every buy, skip, cut and sale ends in an in-place receipt with "Do another".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cheapest eligible seed visible before buying | partial | partial | no | Seed lots list product, quantity, value and expiry but no unit price or "cheapest" tag (`crop-desk.tsx:1014-1042`); the order form hint says product options carry unit price (`action-fields.ts:489-503`); `get_input_market` has no curated action and renders only as a generic specialist form (`action-catalog.ts:2674-2701`) |
| Direct-seed as a real path with seed unit and rate | yes | yes | no | Guided `plant_field` (`action-catalog.ts:158-165`); seed-rate rows with population gauge (`crop-desk.tsx:1057-1104`); the nursery is a separate optional card (`nursery-card.tsx:59-71`) |
| See which inputs can be skipped and record the skip | no | no | no | No skip action or skip record exists in the catalog; the only input actions are `spray_field`, `fertilise_field` and `order_input` (`action-catalog.ts:232-238,659-666`) |
| Stress trend after a skip (pest, heat, moisture, grade) | partial | partial | no | Pest desk shows pressure against its threshold (`pest-desk.tsx:139-153,234`); stand card carries pest pressure, water and trafficability (`field-stand-card.tsx:26-46,573-590`); no per-skip cause or trend line |
| Hand-cut panel: hours, fatigue before/after, labour cost | partial | partial | no | `postFlowerCutLabour` books hours and pay per crop-year-cut (`labor.ts:245-353`); PPE and shift-cap refusals (`:280-310`); the harvest dialog shows no hours, fatigue or per-cut pay
| Grade the skipped-input lot honestly | partial | yes | no | Grade is a stress-derived band, `A` at 88+, `B` at 72+, `C` at 50+, else cull (`flower-quality.ts:69-82`); packhouse flower grading (`postharvest.ts:91-92,483-486`) |
| Hold without a cooler and see real shelf life | no | no | no | `hold_flowers` requires a serviceable cooler (`storage.ts:1785-1792`); harvest is paused with `COOLING_REQUIRED` (`crop-completion.ts:1445-1480`); the bench's ambient message is the only no-cooler surface (`florist-bench.tsx:403-440`) |
| Sale is never blocked by a hidden cooler rule | no | no | no | `sell_direct` refuses a flower lot without a cooler (`market-channels.ts:799-811`); the refusal code is explained (`language.ts:94-95`) but the rule is not shown before the form |
| Sell low-grade bunches through a direct channel | partial | yes | no | Guided sale wizard names the flower family and shows a quote ladder (`grain-sale-wizard.tsx:19-36,119-166`); `sell_direct` (`action-catalog.ts:814-821`); florist demand cap settlement (`action-catalog.ts:1323-1329`) |
| Settled price read-only, typed price ignored | partial | yes | no | `estimateSale` builds a labelled estimate from the engine quote (`sale-estimate.ts:35-108`); the wizard says a typed price is ignored (`grain-sale-wizard.tsx:241-244`); the flower settle form has no price field at all (`action-fields.ts:916-919`) |
| Compare low-input versus high-input margin | no | no | no | Only packing-line comparison exists (`processing-plan.ts:377-397`, `processing-desk.tsx:785-800`); no enterprise comparison anywhere |
| Frugal plan card: seed, skips, saved total, cost so far | no | no | no | Absent; the flower enterprise panel shows revenue, cost and margin only (`finance-desk.tsx:1390-1429`) |
| Warnings: pest over threshold, heat at bloom, shelf < 2 days, grade below buyer | partial | partial | partial | Pest threshold (`pest-desk.tsx:139-153`); vase-life flags (`lot-quality.ts:514-522`); `UNACCEPTED_GRADE` explains a refused grade (`language.ts:331`); no bloom heat warning on the stand |
| In-dialog receipt with saved versus lost | partial | partial | no | Generic receipt with up to four money lines and a seal (`action-dialog.tsx:884-940`); no saved/risk pairing |
| Empty state teaching the frugal first move | no | n/a | n/a | No flower empty state; the Florist bench returns `null` with no lots or crop rows (`florist-bench.tsx:72`) |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists; n/a = the mode has no such surface.

## Gaps

- **There is no Frugal plan.** Nothing tracks dollars saved, inputs skipped or the cost those skips produced; the only flower money surface is the enterprise budget (`finance-desk.tsx:1390-1429`), which has no saved-versus-lost split.
- **A skip is not an action.** There is no control to deliberately withhold a spray or fertilizer and record why; the player can only not do it, so no surface can later attribute a grade loss to the choice.
- **The seed shelf has no price.** Seed lots show quantity, value and expiry, not the unit price (`crop-desk.tsx:1014-1042`), and `get_input_market` is only a generic specialist form, so "cheapest eligible" is not a visible fact.
- **The hand-cut cost is invisible before the cut.** Hours, pay, PPE and shift-cap refusals are settled in `labor.ts:245-353`, but the harvest dialog previews none of them, and fatigue is not shown at the decision point.
- **The no-cooler fantasy is refused by the engine, not the UI.** A cut is paused, a hold is refused and a sale is refused without a serviceable cooler (`crop-completion.ts:1445-1480`, `storage.ts:1785-1792`, `market-channels.ts:799-811`). The cooler itself costs $4,000, 24 owner hours and $9/day of energy (`infrastructure-assets.ts:370-390`), which is a capital decision the frugal persona must see before the first cut.
- **No compare drawer.** The only comparison in the dashboard is between packing lines (`processing-plan.ts:377-397`), never low versus high input for the same crop.
- **The stress story is scattered.** Pest pressure lives in the Pest desk, water and trafficability on the stand card, heat in alerts, grade only after a cut; no single stand card tells the trend.
- **Shelf life without a cooler is unlabelled.** The sale gate can say vase life is not published (`flower-plan.ts:48-54`), but no surface says "not tracked" for an uncooled lot.
- **No flower suggestions or teaching.** `suggestions.ts`, `hints.ts`, `tutorial.ts` and `onboarding.ts` have no flower branch, so a frugal player is never prompted to scout instead of spray or to compare margins.

## Proposed UX

- **Frugal plan card (top of the desk):** `Seed: cut_flowers @ $3.10/lb (cheapest eligible)` marked on its row, `Inputs skipped: 2 sprays, 0 fertilizer`, a running `Saved $184` and, beside it in the same block, `Cost so far: grade B not A, 38 bunches lost to spoilage`. The two numbers are never separated.
- **Stand card:** bloom stage or an honest not-published chip, stress chips `Pest: moderate`, `Heat: watch`, `Dry: ok` each with an icon and a word, a grade trend from the last two cuts, and `Inputs this season: 1 spray, 0 fertilizer`.
- **Decision cards:** `Skip this spray` and `Skip this fertilizer` as first-class cards. The skip preview shows `Saves about $64`, `Expected grade loss 1 band` labelled as an estimate, `Pest pressure low -> moderate`, and a `May not be modelled` note when the engine has no effect. A second button, `Spray instead`, opens the normal form.
- **Hand-cut panel:** `Acres 12 · hours needed 5.5 · owner hours left 7`, a fatigue bar before and after, `Labour $88` and the crew assigned. When hours exceed the shift, it says `The cut will finish tomorrow` and offers the queue.
- **Lean cooler strip:** one row per lot with stems or bunches, grade, `6 days left` or `not tracked` (never 0), a decay warning, and `Sell now` / `Cull` on the same row. When no cooler exists, it states the engine rule in one sentence: `A cut, hold or sale needs a serviceable cooler; a cooler costs $4,000 and runs about $9 a day`, with `Build cooler` and `Sell to cull buyer` as the two honest paths.
- **Direct sale panel:** buyer rows with standing, the bunches they will take, accepted grades and the settled or estimated price; the ticket restates requested, sellable and culled bunches.
- **Compare drawer:** two columns, `Low input` and `High input`, with seed, inputs, labour, spoilage, revenue and margin per row, each marked `estimate` or `settled`, and a footer that reconciles `Saved $184` against `Lost $210`, ending `Frugality cost $26 this season` or `Frugality gained $150`.
- **Empty state:** "No stand yet. Cheapest seed first; you can skip the nursery and plant straight into the field." with `Shop seed` as the only primary.
- **Primary flow:** read the plan card -> buy the cheapest marked seed -> plant direct -> scout instead of spray -> read the risk accepted -> hand-cut -> read the receipt -> grade lean -> sell or cull -> open Compare after the first sale.
- **Progressive disclosure:** the plan card and the one next decision are always visible; stress detail, skip history and the comparison are drawers.

## Data and server needs

- Add the per-skip record to the flower plan slice: input, amount saved, day, observed grade before/after, and a `modelled: false` flag when the engine has no effect.
- Project seed lot unit prices and an eligibility marker for the cheapest lot (the catalog already knows crop, unit and price; `SeedDeskView` at `protocol.ts:4094`).
- Publish the cut labour preview from `postFlowerCutLabour` (`labor.ts:245-353`): hours for the acres, pay, PPE state, shift cap remaining and the worker bound.
- Publish cooler capital and operating facts from `FLOWER_COOLER_BUILD_SPEC` (`infrastructure-assets.ts:370-390`) beside the refusal, and the capacity gate numbers (`:487-530`).
- Add a low/high baseline comparison endpoint or a projected row set per crop with `estimate|settled` on every line, or an explicit `baseline unavailable`.
- Surface `get_input_market` and `get_storage_status` as curated Guided readouts with price, unit and stock per row, rather than generic specialist forms.
- Keep `redactSeeds` unchanged; no new hidden number is required for this feature.

## Accessibility

- Keyboard path: Flower desk -> plan card -> skip preview -> confirm, and Flower desk -> stand -> hand-cut preview -> confirm; focus trapped and restored (`action-dialog.tsx:217`).
- Stress chips and grade bands carry an icon and a word, never colour alone.
- Units everywhere with tabular figures: `$3.10/lb`, `12 acres`, `640 stems`, `22 bunches`, `2.90/bunch`, `1 day left`.
- The Compare drawer has a text summary and a table toggle; the saved-versus-lost sentence is plain prose.
- Reduced motion stops the saved-total tick and count-ups; final numbers appear.
- 8th-grade copy; "direct seed", "grade band", "vase life" and "margin" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** inputs cost money and may help; flowers are cut and sold by the bunch; cheap is not the same as profitable.
- **Likely misconception:** that skipping inputs is free money. The correction is the plan card pairing every skip with its observed cost in grade or losses.
- **First success:** a first hand-cut lot sold at a price that covers its seed and labour.
- **Teaching order:** cheapest seed, then hand-cut and sell, then one deliberate skip with its trade-off, then lean grading, then holding, then the comparison.
- **Safe practice:** practice mode; skips are labelled experiments and reverse next season; nothing irreversible without a confirm.

## Usability risks

- **Saved dollars read as profit** - prevention: the plan card always shows saved and lost side by side; recovery: the Compare drawer reconciles both.
- **Grade loss is blamed on luck** - prevention: each stress chip names the skipped input that likely caused it; recovery: apply the input and read the next cut.
- **A no-cooler sale is assumed possible** - prevention: the rule and the two paths are stated before the form; recovery: build the cooler or sell to the cull buyer.
- **An estimated margin is trusted as settled** - prevention: estimate and settled markers on every Compare row; recovery: the receipt.
- **Hand-cut hours are discovered after confirmation** - prevention: the preview shows hours, pay, and the shift cap; recovery: queue the rest of the cut.
- **A no-cooler lot reads as zero shelf life** - prevention: `not tracked` is a labelled value; recovery: sell-now or cull on the same row.

## Emotional experience and pacing

- **Before:** a gambler's optimism - I can do this on a shoestring.
- **During:** focused frugality, a small thrill at each confirmed skip and a small worry as stress rises.
- **After:** vindication when margin beats the baseline; honest disappointment when it does not.
- **Peak and ending:** the peak is the first sale where saved inputs and decent grade meet; the ending is the comparison that says what frugality was worth. Remove the feeling of being punished by invisible systems: every loss has a named cause.

## Juice and feedback moments

- **Seed purchased cheap** (level 1): the price line settles with a `cheapest` tag; reduced motion: static tag; sound: none.
- **Skip confirmed** (level 2): the saved total ticks up while the risk note appears; reduced motion: static note; sound: a soft pencil check, opt-in.
- **Hand-cut lot minted** (level 2): the bunch count ticks into the lot and the fatigue bar fills partway; reduced motion: final numbers; sound: a snip, opt-in.
- **Comparison beats baseline** (level 3, milestone): the two margin columns settle and the low-input column lifts with its number; reduced motion: final columns; sound: a quiet satisfied tone, opt-in.

## Open questions

- Does a student accept a lower grade as a fair trade for saved inputs, or do they feel cheated without a clear explanation?
- Is the high-input baseline a fair comparison when the two runs use different field quality?
- How much of the skip lesson should be taught before the first season ends?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The cheapest eligible seed is identifiable, with its unit price, without buying anything.
- [ ] Direct seeding is presented as a real path with its seed unit and rate shown.
- [ ] Skipping an input shows the saved cost and an honest statement of risk, and the stand's stress responds visibly if the engine models it.
- [ ] A hand cut posts a real labour charge and shows hours and fatigue before it is confirmed.
- [ ] A lot without a cooler shows its actual shelf life or `not tracked`, and the cooler rule is stated before a cut, hold or sale.
- [ ] The sale price is engine-settled and the ticket shows grade and quantity.
- [ ] The Compare drawer labels every row as estimate or settled and reconciles saved against lost.
- [ ] No raw tool name, JSON or lot id appears on the plan card, stand card or sale ticket; seed lots, fields, lots and buyers are picked from named lists.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Whether low-input choices actually change pest pressure, quality and price is engine modelling; the UI shows the engine's effect and an honest "no modelled effect" state if it is absent.
- A no-cooler holding path and a no-line grading path are catalog/engine capabilities; the UI must not simulate them. Today the cooler is required for cut, hold and sale (`crop-completion.ts:1445-1480`, `storage.ts:1785-1792`, `market-channels.ts:799-811`).
- Direct-channel premiums, standing and capacity are engine truth (`direct-channels.ts:42-110`).
- If the engine cannot produce a high-input baseline for the same seed, the Compare drawer shows "baseline unavailable" instead of inventing one.
