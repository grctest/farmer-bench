# Consequence audit: alfalfa - gameplay UX prompt

> Adapted from `prompts/consequences/crops/14-alfalfa.md`. Focus: the Guided Farm experience of a perennial hay stand across several years of cuts, rain, wet bales and slow stand decline.

## Player fantasy

You seed an alfalfa stand and live with it for years. Each cut is a judgement: cut now for quality, wait for tonnage, bale dry or gamble on the weather. You want to feel the stand as a living asset - thickening in a good year, thinning under pressure, winterkilling after a late seeding - and to know that a wet bale in the barn is a fire risk, not just a bad grade.

## Goals

- **See the baseline:** stand id, stand age, cuts this year, GDD per cut toward 1,000 at 5/30 °C, soil pH, cutting work orders, hay lots with moisture, follower field and opening NAV.
- **Name the trigger:** seeding before Aug 10 or after Sep 10, a skipped or late cut, rain on the windrow, baling above 22%, repeated cutting pressure, or a forage buyer rejection.
- **Feel the first effect:** establishment factor, stand-age factor, cut quality, bale moisture, inventory and work-order state.
- **Watch it compound:** stand thinning, forage-quality loss, rain damage, combustion hazard and grade decay, with stand age falling toward the 0.65 floor.
- **See it spread:** the +2% rotation quality to the follower field, wet bales heating in shared hay storage, sample lots at every buyer.
- **Find it again after the year boundary:** stand age, thinning, missed cuts, rotation legacy and receivables - the central multi-year test.
- **Act on the first warning:** stand age, winterkill, cut window, rain forecast and bale moisture, each with the enabling tool.
- **Recover at a real cost:** re-seed, re-cut, re-condition bales, divert, or terminate and rotate.
- **Face the buyer:** alfalfa forage grades and bale moisture consumed by processor, feed mill and coop alike.
- **Reconcile:** seed, lime, cutting, baling, freight, sale, receivable, liability and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk stand card (age, cuts, quality), the cutting planner with its window, the windrow and rain card, the bale-moisture card, the hay store with heating risk, and the forage buyer gate.
- **Manual:** the seeding, cutting, baling, storage and selling tool groups - brief.
- **AI cockpit:** stand, cut and hay-store views with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the stand card: age, cuts taken, days to the window, forage quality, hay-store moisture and any heating alert.
2. **Choose** the next action: cut, wait, rake, bale, re-condition, sell or terminate.
3. **Confirm** with the crew hours, the expected quality and moisture, and the rain risk.
4. **See** the cut lot's grade, the stand's response, and the journal line.
5. **Review** whether the stand is still worth another year or should be rotated.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Seed | Field card > Seed | Seed, dates | Establishes the stand; late seeding raises winterkill |
| Cut | Stand card > Cut | `forage_cutter`, window | Creates a cut lot; late cuts lose quality |
| Rake / ted | Field card > Work | Work order | Speeds drying and reduces rain damage |
| Bale | Field card > Bale | Moisture target | Creates hay lots; wet bales carry a heating hazard |
| Re-condition | Hay store > Lot | Lot | Lowers moisture at a cost; does not restore lost grade |
| Sell | Hay store > Sell | Buyer, lot | Quote from grade and moisture |
| Terminate / rotate | Stand card > Terminate | - | Ends the stand and credits the follower field |

- **Control specifics:** the bale moisture target is a bounded number (%, default 15, capped at the 22% severe band) with heating risk updating; the cut date is a window picker with the rain forecast beside it; buyer and hay lot are pickers.
- **Bounds, units and defaults:** bales are bounded by the swath; re-condition cost is charged per lot; every value shows its unit (%, t, $, days) and the safe band where one exists.

## Screens and panels

- **Stand header:** crop, stand age, cuts this year out of four windows, GDD per cut, soil pH, last cut quality, winterkill risk.
- **Cut planner:** window open and close, expected quality and tonnage, rain forecast, crew and cutter availability.
- **Bale card:** moisture against the 14-16% target, the 15-18% safe band, and the severe band near 22%.
- **Hay store:** lots, grade, moisture, heating risk, days stored.
- **Follower preview:** the +2% rotation quality and any rotation pressure passed on.
- **Empty state:** "No alfalfa yet. Seed a stand in late summer; it will pay for several years if you keep it healthy."

## Feedback and consequences

- **Before commitment:** seed and lime cost, cut crew hours, baling cost, and the buyer's quote with its moisture basis.
- **After commitment:** the cut lot grade, the stand-age change, and the journal line.
- **Warnings:** seeding window closing, winterkill risk, cut window closing, rain on the windrow, bale above 22%, hay store heating, buyer will refuse.
- **Never hide:** stand decline, a sample lot, a heating hazard, or the fact that re-conditioning cannot restore full value.
- **Deal before commitment:** the bale dialog shows bales x cost, the round cost, cash before → after, the moisture reading against the 14-16% target and the heating warning; the sale dialog shows grade, moisture and each buyer's discount before Confirm.
- **In-dialog receipt:** the cut, bale and sale dialogs keep a receipt - tonnes, grade, moisture, heating risk, price - with "Do another".

## Progression and unlocks

- **New player:** seed on time, take one clean cut, bale dry and sell it.
- **Mid game:** time cuts against rain, manage hay moisture, watch stand age.
- **Later:** multi-year stand management, terminate-and-rotate decisions, and the rotation credit to the follower.

## Failure and recovery

- "The stand was seeded late and winterkill has thinned it." -> Re-seed, or terminate and rotate.
- "The windrow is caught in rain. Quality is falling." -> Rake and re-dry, or accept the downgrade.
- "This bale is at 24% moisture. It can heat and catch fire." -> Re-condition, divert, or dispose.
- "The cut window closed. Quality and root reserves are lower." -> Take the late cut with the penalty shown.
- "The buyer refused the lot: it grades sample." -> Feed mill or coop fallback, or divert.
- Every rejection keeps the lot selected and names the next valid action.

## Workers and automation

- Cutting and baling are work orders; the crew panel shows the forage cutter and any downtime.
- The plan queue can stage cut -> rake -> bale -> store, with the weather risk on each step.
- A contractor cut is a booking with its own schedule and cost.

## Accessibility and comfort

- Keyboard path: stand list -> stand card -> cut -> bale -> sell.
- Moisture is always percent with the safe band marked in text, not colour alone.
- Tonnes, dollars and days use tabular figures with units.
- Reduced motion for the stand-age chart; no flashing on a rain warning.
- Plain copy for winterkill, windrow and heating risk, with first-use tooltips.
- **Mobile and a11y gates:** the stand card, hay store and buyer gate fit 360 px without horizontal overflow; the moisture input and bale controls are 44 px targets; axe reports no serious or critical violations in the hay-store dialog; the moisture chip's accessible name includes the safe band ("Bale moisture 24 percent, severe band above 22").

## Player mental model and learnability

- **Prerequisites:** alfalfa is a perennial cut several times a year; hay must be dry to store; a stand thins with age.
- **Likely misconception:** "A cut removes the stand." The stand card must show regrowth after a legitimate cut, so the player sees cutting as a cycle, not a harvest that ends the field.
- **First success:** one dry bale that sells at a good grade.
- **Teaching order:** seeding window -> first cut -> drying and rain -> bale moisture -> stand age -> rotation and termination.
- **Safe practice:** practice stand; a cut is reversible only in preview, but the stand persists so the lesson is cheap.

## Usability risks

- **A wet bale is stored as if dry** - prevention: the bale card blocks storage above the severe band and names the heating hazard; recovery: re-condition or divert.
- **Stand decline is invisible until it is sudden** - prevention: the stand card always shows age and the stand-age factor band; recovery: terminate and rotate with the credit shown.
- **A rain-damaged lot is assumed to recover with drying** - prevention: the lot keeps its rain-damage grade; recovery: sell at the true grade or divert.
- **The rotation credit is read as guaranteed** - prevention: the follower preview labels it as applied at the next crop, not cash; recovery: the follower's own card shows the result.
- **The bale dialog traps the player above the moisture band** - prevention: Escape closes it with a discard guard and focus returns to the bale card; recovery: the draft keeps the entered target so nothing is retyped.
- **A missing moisture reading reads as dry** - prevention: the chip shows "moisture unavailable" and blocks storage, never 0%; recovery: re-test or divert with the reason on the receipt.

## Emotional experience and pacing

- **Before:** patience and a long view - this is a multi-year relationship.
- **During:** weather-watching urgency at each cut; quiet rhythm in the barn.
- **After:** satisfaction in a dry, high-grade bale; resignation when the stand ages out.
- **Peak and ending:** the best cut of the year is the peak; terminating the stand is the ending. Remove the feeling that the stand failed overnight.

## Juice and feedback moments

- **Cut begins** (level 2): the cutter sweeps the field and the stand card swaps to regrowth; reduced motion: static stage change; sound: a low mower hum, opt-in.
- **Bale moisture reads dry** (level 1): the moisture chip lands in the safe band; reduced motion: static chip; sound: none.
- **Wet-bale warning** (level 2): the hay-store card warms and names the hazard; reduced motion: static amber card; sound: one low note, opt-in.
- **Stand terminated and rotated** (level 3): the follower field receives the +2% credit on a summary card; reduced motion: static summary; sound: quiet, no fanfare.

## Open questions

- How visible should stand age be - a number, a band, or only the agronomist's advice?
- Should a wet bale ever actually combust, or is the hazard warning enough for students?
- How many cuts should a stand survive before the player is nudged to rotate?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each cut lot is graded independently and the stand visibly regrows.
- [ ] Bale moisture is shown against the safe band before storage.
- [ ] A sample or wet lot earns less at processor, feed mill and coop alike.
- [ ] Stand age, thinning and missed cuts survive the year boundary.
- [ ] Terminate-and-rotate is charged once and passes the rotation credit exactly once.
- [ ] Bale moisture is bounded, unit-labelled, defaults to 15% and cannot pass storage above the severe band.
- [ ] The bale dialog closes on Escape and returns focus to the bale card with the draft intact.
- [ ] A missing moisture reading blocks storage and reads "unavailable", never 0.
- [ ] The cut receipt shows tonnes, grade and moisture before the next cut is offered.
- [ ] The hay store at 360 px has no horizontal overflow and no serious or critical axe violations.

## Core dependencies (out of scope)

- Stand-age, establishment and forage-quality models are engine calibration; the UI displays them.
- Bale moisture and heating risk are engine rules.
- Buyer grades and contract terms are catalog truth; settlement is engine settlement.
