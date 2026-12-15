# Baler + hay equipment - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-20-baler-hay-equipment.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The windrow is dry, the sky is clear, and you are racing the weather to get the hay in. You test the moisture, decide whether to bale now or let it cure another day, and stack bales that will feed the herd all winter - or smoke in the barn if you rushed.

## Goals

- Make moisture the star: cut at 20-30%, bale at 15-18%, and a clear danger zone above that.
- Make spontaneous combustion a understandable, preventable Night risk with a visible consequence.
- Make the contractor alternative an honest economic comparison, not a hidden default.
- Make bale quality, storage capacity and feed value visible downstream.
- Keep the baler's wear, service, breakdown, repair and lay-up in the same asset page.
- Every bale job traceable by field, moisture and lot quality.

## Where it appears

- **Guided Farm:** a "Hay is ready?" card with a moisture gauge and a bale-now / wait verdict; a **Baling Planner**; a combustion-risk alert card; a contractor compare card; a bale-lot quality card.
- **Manual:** the baler in the machinery roster; `bale_straw` and `bale_forage` work-order forms; moisture test action; storage panel; repair and lay-up forms.
- **AI cockpit:** a baling job view showing moisture at decision time, forecast, bales made, lot quality and combustion outcome - ideal for comparing a cautious model to an eager one.

## Core loop

1. **Notice** - the field card shows "Cut 2 days ago - moisture 22%" and the forecast shows rain tomorrow.
2. **Choose** - test moisture, then decide to bale, wait, or call the contractor.
3. **Adjust** - pick the windrow and the operation (forage or straw); choose bale size/density if exposed.
4. **Confirm** - the preview shows bales, acres, hours, diesel, cost, expected lot quality and a combustion-risk badge.
5. **See** - bales enter storage with a quality grade; at Night a wet lot may heat.
6. **Continue** - feed or sell the good lots; open and inspect a suspect lot.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease baler | Shop > Machinery | New, used or lease | Cash or lease posts; 7-day lead |
| Attach | Baler card > Attach | 75 hp+ tractor, operation | Attachment bound; 0.5 h charged |
| Test moisture | Field card, planner | Windrow | Moisture reading with safe-band verdict |
| Bale | Field card, plan queue | Field, operation, windrow, operator | Work order runs; bales created; diesel and hours charged |
| Hire contractor | Planner > Contractor | Acres, operation | Contractor bales the field for a fee; no machine hours |
| Store / move bales | Storage panel | Lot, destination | Bales placed within capacity |
| Service / repair | Baler card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Baler card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Baler | Private or auction | Proceeds or receivable |

- Moisture is read from the test, not typed: the windrow picker drives the gauge; the operation (Forage / Straw) is a segmented choice; bale size and density are selects from the catalog with defaults; field and operator are pickers.

## Screens and panels

- **Baling Planner:** windrow picker, moisture gauge with three bands (too wet to bale / safe 15-18% / still curing 18-20%+), weather forecast, contractor price, and a live preview.
- **Moisture gauge:** needle with labeled bands and a plain verdict ("Bale now: safe" / "Wait: too wet" / "Rained on: quality dropping").
- **Bale lot card:** bales, average moisture, quality grade, feed value, storage location, combustion-risk badge, and a "sell / feed / discard" action set.
- **Combustion alert:** "Lot A is heating - 41 °C. Open the stack or move it before it smolders." with actions.
- **Contractor compare:** own cost (diesel, hours, wear) versus contractor fee, with a recommendation that explains itself.
- **Shop compare card:** new / used / lease, 7-day lead, 75 hp, 1.5 m.
- **Records:** bale log by field and lot.

## Feedback and consequences

- **Before commitment:** bales, acres, moisture verdict, diesel, hours, cost, expected quality, and a combustion-risk badge for wet windrows.
- **After commitment:** bales enter storage with a grade; the ledger posts; a wet lot sets a Night risk flag.
- **Wet baling is a choice with a face:** "Baling at 24% - expected quality drop and combustion risk" is shown before confirm, and the resulting lot carries the badge.
- **Rain:** a rained-on windrow shows a haircut to quality and a "wait or bale at a loss" choice.
- **Storage full:** baling queues with "Clear storage" or "Sell bales" as the next step.
- **Contractor:** shows exactly what the player avoids (hours, wear) and what they pay.
- **The deal before the trigger:** the preview shows bales, acres, the moisture verdict, diesel, hours, cost, expected grade and the combustion-risk badge together, so baling wet is a priced choice, not an accident.
- **In-dialog receipt:** the result stage seals the job and keeps the settled bales, acres, fuel, hours, cost and the lot's grade and risk badge with "Bale another lot" and "Done".

## Progression and unlocks

- Unlocks at the first hay or straw harvest; the first job is guided with a safe moisture window.
- Later unlocks: moisture testing, contractor comparison, bale lots and storage, combustion management, bale settings.
- Knowledge cards: "The 15-18% rule", "Why wet hay catches fire", "Bale it or hire it?".

## Failure and recovery

- **Underpowered tractor:** hp comparison and picker.
- **Wet or rained-on windrow:** warning with wait/bale options; never a silent quality loss.
- **Untrafficable field:** refusal with next window.
- **Missing operator:** queue with assignment shortcut.
- **Combustion-risk lot:** alert with open/move/discard actions and the cost of each.
- **Grounded or broken baler:** out-of-service card, ETA, repair.
- **Full storage:** queue with clear/sell actions.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double bales, no double diesel, no duplicate lot.

## Workers and automation

- Baling is a crew duty with a tractor-operator requirement; the crew panel shows assignment and hours.
- The player can set a moisture policy ("bale only below 18%") and let crew execute; every job logs the moisture at baling.
- A contractor can be booked automatically by policy; the log shows the fee and the bales received.
- The AI cockpit shows each baling decision with moisture, forecast and outcome.

## Accessibility and comfort

- Keyboard: moisture test and bale actions are reachable in order; the gauge has a text verdict.
- The moisture gauge uses labels and patterns, not red/green alone.
- Combustion alerts are not color-only and persist until resolved.
- Reduced motion removes windrow and gauge animation.
- Units shown (%, bales, ac, h, L, hp, m); moisture is explained ("lower is drier").
- Storage lots are a table with sortable columns.
- At 360 px the moisture gauge, planner fields and storage table wrap with no horizontal overflow, actions are 44 px targets, and axe is clean with the planner and the combustion alert open.
- The gauge's accessible name carries the verdict ("Moisture 22 percent - wait, too wet"), not just a number, and "Bale" / "Test moisture" match their visible labels.

## Player mental model and learnability

- **Prerequisites:** the student knows hay is cut, dried and baled, and that bales store feed for the herd.
- **Likely misconception:** dry-looking hay is safe to bale. The moisture gauge separates the 15-18% safe band from the 18-20% curing zone, and wet bales can heat and burn at Night.
- **First success:** test moisture, bale inside the safe band, and see the bale lot card with a quality grade.
- **Teaching order:** moisture testing, the safe band, bale now vs wait, storage capacity, combustion risk, then contractor compare.
- **Safe practice:** the guided first job uses a safe window, and a rained-on windrow warns rather than silently losing quality.

## Usability risks

- **Baling above the safe band** - prevention: the preview shows "expected quality drop and combustion risk" before confirm; recovery: the lot carries the risk badge and the combustion alert offers open/move/discard.
- **Missing that storage is full** - prevention: the storage panel shows capacity before the job; recovery: the job queues with "Clear storage" or "Sell bales".
- **Ignoring a rained-on windrow** - prevention: a quality haircut is shown with "wait or bale at a loss"; recovery: the player chooses and the log records it.
- **Assuming the contractor fee is pure loss** - prevention: the contractor compare shows the hours and wear avoided beside the fee; recovery: the recommendation explains itself.
- **A windrow greyed out with no reason** - prevention: disabled windrows say why ("still curing", "rained on", "no windrow"); recovery: the row links to test moisture or rake.
- **A missing moisture reading treated as safe** - prevention: an untested windrow shows "moisture unknown - test first" and Bale stays amber; recovery: Test moisture is one click from the row.
- **The combustion risk being buried after confirm** - prevention: the risk badge is repeated on the receipt and the lot card, and the Night alert persists until resolved; recovery: open/move/discard actions with costs.

## Emotional experience and pacing

- **Before:** weather tension - the windrow is dry but the sky is deciding.
- **During:** a race-like focus testing, deciding and baling.
- **After:** satisfaction of bales in the barn; a sharp lesson if a wet lot heats.
- **Peak and ending:** the bale lot grade settling is the peak; the combustion check at Night is the ending. Remove the smugness of baling wet.

## Juice and feedback moments

- **Moisture test** (level 1): the needle settles in its labeled band with a plain verdict; reduced motion: numeric verdict; sound: none.
- **Baling pass** (level 2): bales drop behind the baler and the storage count rises; reduced motion: counter update; sound: baler thump, opt-in.
- **Combustion alert** (level 1): the alert card enters with the lot temperature and actions; reduced motion: same; sound: none.
- **Bale lot graded** (level 2): the quality grade stamps onto the lot card; reduced motion: instant; sound: stamp, opt-in.

## Open questions

- Do students understand the difference between the harvest range (20-30%) and the bale band (15-18%)?
- Is the Night combustion consequence dramatic enough to teach without being punishing?
- When is hiring the contractor actually the better deal, and does the compare say so honestly?

## Acceptance criteria

- [ ] A student can bale a field and understand the moisture verdict without reading JSON or a tool name.
- [ ] The safe band (15-18%) and the harvest range (20-30%) are explained in the UI.
- [ ] Baling above the safe band previews a quality drop and a combustion risk.
- [ ] A wet lot produces a visible Night consequence with recovery actions.
- [ ] The contractor alternative shows its fee and the costs it avoids.
- [ ] Bales, quality, storage and cash each change exactly once.
- [ ] Full storage blocks the job with a clear next step.
- [ ] The bale log is inspectable per field and lot.
- [ ] No raw tool name, JSON or id appears on the baling surface; the moisture gauge shows the safe bale band and the harvest range as distinct labelled bands.
- [ ] An untested windrow cannot read as safe: it shows "moisture unknown - test first" and Bale stays amber.
- [ ] The deal (bales, acres, moisture verdict, diesel, hours, cost, expected grade, risk badge) is visible before Bale, and the receipt keeps the lot grade and risk.
- [ ] At 360 px the planner and storage table have no horizontal overflow and axe is clean with the combustion alert open.
- [ ] A test names the wet-baling path: baling above the band previews the quality drop and risk, and the resulting lot carries the badge.

## Core dependencies (out of scope)

- The exact moisture-to-quality, combustion probability, feed value and contractor pricing math are engine-owned.
- Working width, tractor requirement and bale sizes come from the catalog/engine.
- A baler calibration control should exist only if the engine consumes it; if calibration has no settlement consumer, show moisture and density as read-only feedback instead.
- Repair quotes, downtime and auction economics are engine numbers.
