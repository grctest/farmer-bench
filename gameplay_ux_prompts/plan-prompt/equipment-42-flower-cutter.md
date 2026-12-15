# Flower cutter - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-42-flower-cutter.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are cutting flowers at dawn with a small crew, filling buckets before the heat and the rain ruin the bloom. It is delicate, time-sensitive work: the right bloom stage, a clean cut, a fast trip to the cooler, and a florist who pays for quality.

## Goals

- Make the cutter a real machine with a real crew: acquire (7-day lead), mount on a tractor, bind a qualified cutting crew, cut at a stem rate, and pay wages.
- Enforce the exact scope: `cut_flowers` and `sunflower_flowers` only. Never fall back to a combine, corn header or generic mower.
- Make bloom stage, rain, cooler capacity and grade the core decisions.
- Make per-cut labour hours and the wage bill visible.
- Support wear, service, repair, lay-up, resale and NAV.

## Where it appears

- **Guided Farm:** Shop card "Flower cutting implement"; field quick action "Cut flowers"; Plan-queue chore; Inbox bunch report; journal; cooler card; crew panel; suggestion "Cut before the rain".
- **Manual:** Machinery tools (buy, lease, configure), cutting work-order form with crew binding, cooler handoff.
- **AI cockpit:** Trace shows the cutter, crew, per-cut hours, bloom decision, cooler destination and sale.

## Core loop

1. **Notice** a flower block at the right bloom stage and the forecast.
2. **Choose** buy, lease or hire; check the 7-day lead.
3. **Confirm** the tractor, cutter and cutting crew.
4. **Cut** and see stems per hour, crew hours and wage cost.
5. **Move** stems into the cooler within capacity.
6. **See** the bunch grade and projected sale value.
7. **Decide** next: sell, hold, service, repair or lay up.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease cutter | Shop → Equipment | Payment tab | Asset after 7-day lead |
| Configure | Machine detail → Configure | Tractor, cutter | Mounted setup |
| Bind cutting crew | Work order → Crew | Qualified workers | Crew assigned; hours per cut estimated |
| Cut flowers | Field quick action | Field, crew, cutter | Work order; stems cut; wages posted |
| Move to cooler | Pass card → Cooler | Bunches, cooler | Stored within capacity |
| Service / repair | Machine detail | Option | Cost, downtime, restored condition |
| Lay up / sell | Machine detail | Shed / sale type | Stored or disposed |

- Field, tractor, cutter, crew and cooler slot are named pickers, never typed ids; stem count is bounded by the block's standing stems and defaults to what the cooler and crew-hours can take, and the payment tab defaults to the cheapest usable term.

## Screens and panels

- **Shop card:** "Flower cutting implement", crop chips "Cut flowers, Sunflower flowers" only, 7-day delivery, price figures, and a "Crew-operated" badge.
- **Pre-cut dialog:** bloom stage, acres, expected stems/ac, crew size and skill, per-cut hours, wage estimate, weather, cooler space, and a cost preview.
- **Pass card:** acres cut, stems harvested, bunches, crew hours, cooler fill.
- **Cooler card:** capacity, bunches inside, temperature, days held, and a "move to sale" action.
- **Bunch/lot card:** flower type, stems, grade, cold-chain entry time, and value.
- **Crew panel:** assigned workers, qualification, fatigue, hours, wages posted.
- **Journal:** cut, labour, grade and sale lines.

## Feedback and consequences

- **Before:** per-cut hours, wage cost, bloom grade forecast, rain risk, cooler capacity.
- **After:** stems, grade, wage line, wear, condition.
- **No-substitute rule:** if the player selects a combine, corn header or mower for a flower cut, the UI refuses: "Only the flower cutting implement can cut flowers. A combine or mower would damage the bloom." This refusal must be non-destructive and offer the cutter.
- **Crew missing:** "A qualified cutting crew is required. Nobody is assigned."
- **Crew unqualified:** "This worker is not qualified for flower cutting."
- **Blocked queue:** "Field is too wet - crew queued until it dries."
- **Cooler full:** "The cooler is full - 40 bunches max. Sell or expand."
- **Rain on bloom:** "Rain will lower the grade of open blooms. Cut now or wait."
- **Receipt, in the dialog:** the pass card stays open after the cut with stems, bunches, crew hours, wages posted, wear and cooler fill, plus "Cut another block" - closing it must not push the result to a toast.
- **Deal visible before commitment:** the pre-cut review shows stems/ac as an estimate, per-cut hours, wage cost, cooler space after and the grade forecast labelled as a forecast before the crew is bound.

## Progression and unlocks

- Appears when the player plants cut flowers or sunflowers.
- Tutorial chain: acquire → crew → cut one block → cooler → sell.
- Later objectives: hit a premium grade, cut before rain, keep the cooler from overflowing, and run a second season with the same cutter.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| 7-day lead not cleared | "Cutter arrives in N days." | Plan the window or lease |
| Out-of-scope crop | "This cutter only cuts cut flowers and sunflower flowers." | Pick the right field |
| Combine substitution | "A combine cannot cut flowers." | Use the cutter |
| Mud/frost/rain | Specific reason + effect | Wait or accept with grade warning |
| Full cooler | "Cooler full." | Sell, move or expand |
| Missing/unqualified crew | "Assign a qualified crew." | Crew picker |
| Dry tank | "Refill queued." | Wait |
| Grounded machine | "Repair first." | Repair |
| Rejected quote/sale | Specific reason | Retry |

## Workers and automation

- The cutting crew is the heart of this machine: qualification, per-cut hours, fatigue and wages all show in the crew panel.
- Batch: assign crew, cut field A, move to cooler, sell.
- No robotic cutting; queued work resolves at Night with a labour report.

## Accessibility and comfort

- Keyboard: crew picker, bloom-stage info, confirm.
- Stems, bunches, hours, wages all with units.
- Grade uses text + chip.
- Weather risk is a sentence.
- Reduced motion.
- Screen-reader labels on worker and cooler lists.
- At 360 px the pre-cut dialog stacks bloom, crew and cooler fields in one column with 44 px steppers; the crew and cooler lists never scroll sideways.
- Axe serious/critical clean on the pre-cut dialog and pass card; each grade chip's accessible name matches its visible letter and word.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers are a crop with a harvest window and that a machine plus crew does the cutting.
- **Likely misconception:** any harvesting machine can cut flowers. Only the flower cutting implement works on the two flower crops; a combine or mower damages the bloom, and the refusal must say so.
- **First success:** acquire the cutter, bind a qualified crew, cut one small flower block and move the bunches into the cooler.
- **Teaching order:** the two-crop scope, acquisition and 7-day lead, crew qualification, bloom stage and weather, cooler capacity, sale grade.
- **Safe practice:** a small flower block with a nearby cooler lets the first cut finish even if the crew is slow.

## Usability risks

- **Selecting a combine or mower for the cut** - prevention: the work-order form offers only the cutter for flower crops and greys the rest; recovery: the refusal is non-destructive and offers the cutter.
- **Cutting with no qualified crew** - prevention: the crew picker shows qualification and warns before confirm; recovery: "Assign a qualified crew" with the picker open.
- **Overfilling the cooler** - prevention: the pre-cut dialog shows cooler space and the 40-bunch cap; recovery: sell or expand, and the pass card shows the overflow.
- **Cutting open blooms before rain** - prevention: the pre-cut dialog pairs bloom stage with the rain forecast and a grade warning; recovery: the lot card shows the grade actually earned.
- **A disabled "Cut flowers" with no visible reason** - prevention: the button states the blocking cause (no qualified crew, cutter grounded, field too wet); recovery: each cause links to the crew picker, repair or wait.
- **Treating the wage estimate as the settled bill** - prevention: wages are marked "(estimate)" until the pass posts; recovery: the pass card shows posted hours and wages beside the estimate.

## Emotional experience and pacing

- **Before:** dawn-work anticipation and a little time pressure.
- **During:** busy, careful cutting with the crew's hours ticking.
- **After:** pride in a graded bunch; a fair lesson when rain wins.
- **Peak and ending:** the cooler filling with bunches is the peak; the bunch grade and sale value is the ending.

## Juice and feedback moments

- **Cut starts** (level 2): the tractor and cutter line the block and stems begin to count; reduced motion: instant counters; sound: snips, opt-in.
- **Pass complete** (level 3): bunches stack into the cooler and the grade chip settles; reduced motion: final counts; sound: bucket set-down, opt-in.
- **Rain warning** (level 1): a rain chip beside the bloom stage with "Cut now or wait"; reduced motion: same; sound: none.
- **Crew fatigue** (level 1): the crew row shows fatigue next to hours; reduced motion: same; sound: none.

## Open questions

- Is the two-crop scope understood as a rule or as a limitation to argue with?
- Does the 7-day lead create a satisfying plan or just a wait?
- Which does a student feel more: wage cost or cooler space?

## Acceptance criteria

- [ ] A student can acquire, crew, cut, cool and sell without JSON.
- [ ] The exact two-crop scope is enforced and explained.
- [ ] No combine/header/mower can complete a flower cut.
- [ ] Per-cut hours and wages are shown before and after.
- [ ] A missing or unqualified crew blocks the cut.
- [ ] Bloom stage and rain affect grade.
- [ ] Cooler capacity gates the harvest.
- [ ] Wear/service/repair/lay-up/resale settle once.
- [ ] The AI cockpit can replay the crew and grade decisions.
- [ ] No raw tool name, JSON or crop id appears on a player surface; the two allowed crops read "Cut flowers" and "Sunflower flowers".
- [ ] Every number is bounded and unit-labelled (stems, bunches, h, $, °, days), and the crew size defaults to the available qualified crew.
- [ ] The pre-cut dialog shows estimate-labelled stems, hours, wages and cooler space before commitment, and the pass card is the receipt.
- [ ] At 360 px there is no horizontal overflow, crew and cooler targets are 44 px, axe is serious/critical clean, and names match visible content.
- [ ] A test names the combine/mower refusal as non-destructive with the cutter offered.

## Core dependencies (out of scope)

- Cutting is not yet a schedulable work-order operation or specialty for `cut_flowers`; this is a core scheduler dependency. The UI must show the queue state honestly.
- Stem rate, bloom grade and cold-chain math live in the engine.
- The flower cooler is a capital asset with its own basis; capacity is engine-side.
- Resale fee math is engine-side; the UI shows the published fee lines.
