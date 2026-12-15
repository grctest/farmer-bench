# Consequence audit: cover mix - gameplay UX prompt

> Adapted from `prompts/consequences/crops/15-cover-mix.md`. Focus: the Guided Farm experience of a cover crop that is never sold - its value is soil service, and its failure is a weed seedbank that outlives the year.

## Player fantasy

You seed a cover mix for the soil, not the market. The reward is quiet and real - nitrogen for next year's crop, cleaner ground, a service credit - and the failure is slow and sticky: rye goes to seed, the weed seedbank rises, and next spring's planting is late. You want to *feel* that stewardship is a real economic choice, not decoration, and that abandoning the termination window has a visible cost.

## Goals

- **See the baseline:** field id, intercrop id, the 70/16/7 lb/ac rye, clover and radish populations, biomass and GDD toward 750 at 0/25 °C, seedbed state, follower field, service-credit watermark and opening NAV.
- **Name the trigger:** seeding before Sep 1 or after Oct 5, never terminating, terminating after seed set, grazing before biomass exists, removing residue, or attempting to sell the mix.
- **Feel the first effect:** the intercrop state, biomass, residue, `weedSeedbank`, soil nitrogen and the work order.
- **Watch it compound:** lost nitrogen credit, rye seed set, weed pressure, a delayed follower planting, and lost service credit.
- **See it spread:** weed escape through `advanceWeedSeedbank` into the follower field, lost nitrogen and quality into the next crop, shared labour and equipment contention.
- **Find it again after the year boundary:** an unterminated stand, the seedbank, residue, lost credit and watermarks.
- **Act on the first warning:** biomass, the termination deadline, seed-set risk and frost, with the enabling tool, before the window closes.
- **Recover at a real cost:** late termination, mowing, grazing, residue management or re-seed.
- **Honour the no-sale rule:** no price, no lot, no donation cash. The only economics are the service credit, nitrogen credit, +2% quality and -0.05 weed pressure, posted once.
- **Reconcile:** seed, interseeding and termination labour, service credit, follower effects and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk cover card (species, biomass, GDD, termination deadline), the interseeding action, the termination card, the grazing action, and the follower-field preview.
- **Manual:** the intercropping tool group (`plant_intercrop`, `terminate_intercrop`, `graze_cover_crop`) - brief.
- **AI cockpit:** the intercrop and follower-field views with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the cover card: biomass, days to the termination deadline, seed-set risk, and the projected service credit.
2. **Choose** to terminate, graze, mow, or leave it - with the consequence of each shown.
3. **Confirm** the labour cost and the expected credit or loss.
4. **See** the termination result, the seedbank change, and the journal line.
5. **Check** the follower preview: what the next cash crop inherits.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Interseed | Field card > Intercrop | `cover_mix`, seeding date | Starts the cover; late seeding lowers biomass |
| Terminate | Cover card > Terminate | `terminate_intercrop`, timing | Ends the cover; timing sets the credit and seed set |
| Graze | Cover card > Graze | Herd, biomass gate | Uses the biomass; denied if no biomass or herd |
| Mow / residue | Cover card > Work | Work order | Manages residue before termination |
| Re-seed | Cover card > Re-seed | Seed | Recovery after a failed stand, at a cost |
| View follower | Cover card > Follower | - | Shows the N, quality and weed effects queued for the next crop |

- **Control specificity:** Terminate is a day action - a bounded day picker defaulted to today, clamped to the open window, with the projected credit and seed-set risk recomputed beside it as the day moves; there is no free-text timing field.
- **Picker over id:** Graze offers the farm's herds by name with head count beside the biomass gate, never a herd id; `cover_mix` and `terminate_intercrop` stay in a title, not on the chip.
- **Bounds, units and defaults:** Biomass in lb/ac against the grazing gate, GDD toward 750, seed rate in lb/ac with the 70/16/7 rye/clover/radish split as the labelled default, and the service credit in ¢/ac - each read-only or bounded.

## Screens and panels

- **Cover header:** species mix, biomass, GDD out of 750, seeded day, termination deadline, frost risk, seed-set flag.
- **Service card:** the projected 5,000¢/ac service credit, its field-year watermark, and whether it is earned, reduced or lost.
- **Seedbank panel:** current weed pressure and the trend, with the seed-set contribution named.
- **Follower preview:** +38 lb/ac N, +2% quality, -0.05 weed pressure, and which of them are currently at risk.
- **No-sale panel:** "This crop is not sold. Its value is the soil service credit and the next crop." - no price, no Sell button.
- **Empty state:** "No cover yet. Interseed between Sep 1 and Oct 5; terminate before the rye sets seed."

## Feedback and consequences

- **Before commitment:** seed and labour cost, the projected credit, and what leaving it standing would do to the follower.
- **After commitment:** the seedbank change, the credit posting, and the follower-field effects.
- **Warnings:** seeding window closing, low biomass, termination deadline near, rye heading, frost, grazing denied for lack of biomass.
- **Never hide:** a reduced or lost credit, a rising seedbank, or the planting delay carried to the next crop.
- **Receipt in the dialog:** after termination, the same card keeps the result - credit earned or reduced, seed-set yes/no, seedbank delta, follower effects - with a "Do another" back to the cover card; it never collapses into a toast alone.
- **The deal before commitment:** seed and labour cost, the projected credit, and the follower effect at risk sit beside the Terminate button, with the estimate labelled as an estimate until the posting.

## Progression and unlocks

- **New player:** interseed, terminate once at the right stage, and see the follower credit.
- **Mid game:** balance grazing against biomass, and manage a late termination.
- **Later:** multi-field cover rotations and the seedbank as a long-term asset or liability.

## Failure and recovery

- "The rye has headed. If it sets seed, the weed seedbank rises and next spring's planting is delayed." -> Terminate now.
- "There is not enough biomass to graze." -> Wait, or mow instead.
- "The mix was seeded late and biomass is thin. The service credit will be reduced." -> Accept, or re-seed.
- "This cover has no sale value." -> The panel explains the service credit; there is no buyer to try.
- "The stand survived the winter unterminated." -> Terminate in spring with the delay shown.
- Every denial keeps the field selected and names the next valid action.

## Workers and automation

- Interseeding and termination are work orders with labour hours; the crew panel shows who is assigned.
- Grazing needs a herd and a biomass gate, both shown before the action.
- The plan queue can stage terminate -> mow -> plant follower, with the planting delay visible.

## Accessibility and comfort

- Keyboard path: field list -> cover card -> action -> confirm.
- Biomass, GDD, pounds of nitrogen and the seedbank are shown with units and tabular figures.
- Seed-set risk is icon plus text, never colour alone.
- Reduced motion for the biomass bar; no flashing on a frost warning.
- Plain copy for intercrop, termination and seedbank, with first-use tooltips.
- Names match visible content: the card's accessible name reads "Cover mix - terminate" with the same words on screen, and the seed-set flag carries its text into the name, not only an icon.
- At 360 px the cover card stacks header, service card and follower preview in one column with no horizontal overflow; the biomass bar and the deadline chip stay 44 px tall targets.

## Player mental model and learnability

- **Prerequisites:** a cover crop feeds the soil and suppresses weeds; it must be terminated before it competes with the next crop.
- **Likely misconception:** "A cover crop is a free field." The card must show the seed, labour and termination cost, and that an unterminated cover delays the cash crop.
- **First success:** terminating at the right biomass and seeing the follower preview gain nitrogen and a quality credit.
- **Teaching order:** interseed -> biomass -> terminate -> seedbank -> follower effects -> grazing.
- **Safe practice:** practice field; the seedbank consequence is shown in preview before termination timing is confirmed.

## Usability risks

- **The player hunts for a Sell button** - prevention: the no-sale panel explains the service credit and removes any price display; recovery: the follower preview shows where the value actually lands.
- **Seed set is discovered too late** - prevention: the termination deadline and a heading indicator are always visible; recovery: terminate late with the seedbank cost shown.
- **Grazing is expected to pay cash** - prevention: the graze action shows the biomass gate and the credit effect, not a price; recovery: the denial names the requirement.
- **The service credit is double-counted mentally** - prevention: the watermark shows it is once per field-year; recovery: the ledger line shows the single posting.
- **Grazing is disabled with no visible reason** - prevention: the Graze control keeps its place with "needs a herd and biomass" written under it and the gate value beside it; recovery: the denial names the missing herd or the biomass shortfall and offers mow instead.
- **The projected credit reads as settled** - prevention: the service card marks it "projected - posts at termination" with a dotted underline until the watermark stamps; recovery: the receipt repeats the posted figure.
- **The follower preview overflows on a phone** - prevention: the +38 lb/ac N, +2% quality and -0.05 weed lines wrap as one stacked list with units; recovery: the panel is reachable from the cover card without horizontal scrolling.

## Emotional experience and pacing

- **Before:** a stewardship mood - doing right by the land.
- **During:** quiet attention to biomass and the calendar.
- **After:** satisfaction at a clean termination and a richer follower field; regret at a seed-set mistake.
- **Peak and ending:** the termination pass is the peak; the follower preview is the ending. Remove the feeling that the work was pointless because nothing was sold.

## Juice and feedback moments

- **Canopy closes over the rows** (level 2): the cover card greens up as biomass crosses the threshold; reduced motion: static biomass bar; sound: none.
- **Termination pass** (level 2): the residue settles into the soil and the seedbank chip updates; reduced motion: static state; sound: a soft rustle, opt-in.
- **Service credit posts** (level 3): the credit lands on the season summary with the nitrogen and quality lines; reduced motion: final summary; sound: one warm chime, opt-in.
- **Seed-set warning** (level 2): the rye head icon appears with the deadline; reduced motion: static amber card; sound: one low note, opt-in.

## Open questions

- Should the seedbank be visible as a number, or only as a weed-pressure band on the follower field?
- Is grazing a legitimate strategy here, or a trap that always loses credit?
- How strong should the delayed-planting penalty feel before it becomes frustrating rather than instructive?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] No screen offers a sale price or Sell action for cover mix.
- [ ] The termination deadline and seed-set risk are visible before the window closes.
- [ ] The follower preview shows the N, quality and weed effects at stake.
- [ ] The service credit posts once per field-year and never as buyer cash.
- [ ] An unterminated stand and the seedbank survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; `plant_intercrop` and `terminate_intercrop` live only in a title.
- [ ] The termination day is bounded to the window, unit-labelled, and defaulted to today; biomass, GDD and credit show units and a basis.
- [ ] The projected credit is labelled as an estimate until it posts, and the receipt stage shows the posted value and the seedbank delta.
- [ ] The Graze control, when disabled, shows its reason in text; a test names that the reason is visible.
- [ ] At 360 px the cover card and follower preview have no horizontal overflow, and axe reports no serious or critical violations with the termination dialog open.

## Core dependencies (out of scope)

- Biomass, seedbank and service-credit models are engine calibration; the UI displays them.
- The grazing biomass gate and the termination rules are engine truth.
- The no-sale guard for a null-price crop is catalog and engine truth; the UI never invents a buyer.
