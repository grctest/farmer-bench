# Potatoes - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-12-potato.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the weight of the most demanding crop on the farm: heavy nitrogen, a stone-free seedbed, blight pressure, a bruise-sensitive harvest and a cellar where the crop keeps losing value every thirty days.

## Goals

- Teach the potato chain end to end: plant, protect, harvest gently, cure, store cold, deliver on contract.
- Make the crop-scoped machines a real requirement, not a recommendation.
- Show blight, PVY and blackleg pressure as weather-driven risks with spray windows.
- Make the cure and the cellar clock legible: 10–14 days at 13–16 °C, then 4–10 °C at 90–95% RH, with 1–12% loss per 30 days.
- Show the mandatory next-season plow as a planned obligation.
- Grade honestly: US No.1 / US No.2 / sample.

## Where it appears

- **Guided Farm:** the early-spring plan board, the blight alert card, the harvest banner, the cure countdown and the cellar dashboard.
- **Manual:** the Crop guide, the machine picker, the cellar panel, the Field drawer and the action palette for plant, irrigate, scout, spray, vine kill, harvest, cure, store and deliver.
- **AI cockpit:** a Potato job card with blight pressure, cure status, cellar life and the model's machine and storage decisions.

## Core loop

1. **Notice.** The plan board offers potatoes if the player has the crop-scoped planter or can hire one, and the Field card shows blight pressure after a humid spell.
2. **Choose.** The player picks deep, stone-free ground, sets the N rate, plans a spray schedule and confirms a contract.
3. **Confirm.** The planting dialog shows seed pieces, machine requirement, season-long costs and the next-season plow obligation.
4. **See.** Blight pressure, tuber bulking and a harvest window with a bruise warning.
5. **Do next.** The player harvests with the right harvester, cures the tubers, stores them in the cellar and delivers before the loss clock eats the margin.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the potato guide | Records → Crops → Potatoes | none | Window, cure/cellar profile, machine and contract notes |
| Plant | Field card → Plant | Field, seed pieces, depth, planter | Work order queued with the Mar 25 – May 5 window |
| Irrigate | Field card → Irrigate | Field, amount | Water-use hint and cost |
| Scout blight | Field card → Scout | Field | Blight/PVY/blackleg pressure report |
| Spray | Field card → Spray | Product, rate, timing | Blight suppression preview and PHI window |
| Vine kill | Field card → Vine kill | Method, date | Skin-set and harvest-timing hint |
| Harvest | Field card → Harvest | Harvester, speed, stones | Bruise/stone damage preview and expected cwt |
| Cure | Cellar panel → Cure | Space, temperature, days | Cure progress and expected storability |
| Store | Cellar panel → Store | Cellar, temperature, humidity | Loss-per-30-days projection |
| Deliver | Market desk → Potatoes | Contract, lot | Grade, value and net check |
| Pick the planter and harvester | Machine gate → Planter / Harvester | Crop-scoped machine picker with incompatible machines grouped and explained, plus a hire option | The gate clears only for a potato-scoped machine or a hire |
| Set cure temperature and days | Cure countdown → Cure | Temperature bounded to the cure band, days stepper bounded to 10-14 | Cure progress and expected storability update before starting |
| Set cellar temperature and humidity | Cellar dashboard → Store | Temperature and humidity bounded to the cellar band, with the loss clock beside them | Projected 30-day loss and grade trend update live |

## Screens and panels

- **Potato crop guide.** A "most demanding crop" card with the 200 lb/ac N reference, the crop-scoped machine requirement, the cure/cellar profile and the contract gate.
- **Blight alert card.** Weather-driven pressure, leaf-wetness hours, the spray window and the cost/benefit.
- **Machine gate.** The planter and harvester pickers only accept `potato_planter_4row` and `potato_harvester_2row`; a generic machine is shown greyed out with a reason and a hire option.
- **Harvest panel.** Expected cwt, stone/bruise warning, moisture and a vine-kill readiness check.
- **Cure countdown.** A 10–14 day timer at 13–16 °C with a "why cure?" note; finishing early raises rot risk.
- **Cellar dashboard.** Temperature, humidity, days in store, projected 30-day loss, grade trend and a "deliver now" recommendation.
- **Lot card and Market desk.** US No.1/No.2/sample, bruise, blight, value and contract settlement.
- **Next-season obligation card.** The mandatory plow appears in the autumn plan as a scheduled task.
- **Empty state.** "No potatoes yet" offers a "the demanding crop" lesson.

## Feedback and consequences

- Using the wrong machine is refused with the correct machine named and a hire option.
- Blight pressure rises with humid weather and falls after a timely spray, with the effect shown on the tuber quality.
- Curing too short or too warm lowers storability, shown as a projected loss per 30 days.
- Cellar temperature and humidity move the loss clock and the grade; a warm cellar visibly burns money.
- Stone-heavy ground raises bruise/internal defect and lowers the grade.
- The harvest and delivery actions end in receipts: cwt harvested (or tonnes delivered), grade, value, the round spent, with "Harvest another field" or "Deliver another lot" beside "Done".
- The cure and cellar cards show current state beside the setting - tubers in store, days already cured or stored, stage of the loss clock - and the 30-day loss projects in dollars before a temperature or humidity change is committed.

## Progression and unlocks

- Potatoes unlock after the player has managed a grain dryer, a contract crop and a machine upgrade.
- The cellar dashboard unlocks at the first potato harvest.
- The blight spray planner unlocks with the disease lesson.
- Advanced players can compare vine-kill dates and cure lengths.

## Failure and recovery

- **Blight at harvest:** the lot is downgraded with the reason and the cellar risk shown.
- **No cure or warm cellar:** the dashboard projects the loss and recommends delivery or cooling.
- **Contract rejection:** the grade reason and the lower-grade fallback are shown.
- **Wrong machine:** the order is refused with the right machine and a hire option.
- **Wet or stony field:** the work order is refused or warns with no hidden charge.
- **Missed plow:** the obligation card escalates before next planting.

## Workers and automation

- The crop-scoped planter and harvester appear as machine cards with operator hours.
- Automation rules can hold cellar temperature and humidity and alert at a loss threshold.
- The next-season plow can be scheduled as a standing task.
- The AI cockpit can run a "deliver or hold?" job on a cellar lot.

## Accessibility and comfort

- The cure and cellar clocks are text plus bar, with units (°C, %, days, % loss) spelled out.
- Machine gates explain themselves in plain language, not just a disabled button.
- Blight alerts pair icon, text and color.
- Charts have table alternatives and honor reduced motion.
- The machine gate is a real list, not a dead button: incompatible machines are focusable, announced as "unavailable: requires a potato planter", and the hire option is reachable by keyboard.
- At 360 px the cellar dashboard stacks its temperature, humidity, days and loss figures as labelled rows with no horizontal overflow, and the cure timer reads as text plus bar.

## Player mental model and learnability

- **Prerequisites:** the student has managed a grain dryer, a contract crop and a machine upgrade, and can read a cellar temperature.
- **Likely misconception:** potatoes can be stored straight from the field. The cure countdown must show 10–14 days at 13–16 °C before the cellar drops to 4–10 °C.
- **First success:** plant with the potato planter, harvest with the potato harvester, finish a cure, and watch the 30-day loss projection fall in a cool cellar.
- **Teaching order:** the demanding crop, crop-scoped machines, blight scouting and spray, gentle harvest, curing, cellar temperature and humidity, grading and contract delivery, the next-season plow.
- **Safe practice:** the cellar dashboard projects loss before the lot is at risk, and the machine gate names the right machine plus a hire option instead of a dead end.

## Usability risks

- **Booking a generic planter or harvester** - prevention: the picker greys out non-potato machines with a reason; recovery: the order is refused with the correct machine named and a hire option.
- **Skipping or shortening the cure** - prevention: the countdown explains "why cure?" and flags early finishing as rot risk; recovery: the dashboard shows the projected loss per 30 days.
- **Letting the cellar drift warm** - prevention: temperature and humidity are held on the dashboard with the loss clock; recovery: it recommends cooling or delivery with the dollars.
- **Trusting the grade after a rough harvest** - prevention: the harvest panel previews stone and bruise damage; recovery: the lot card names US No.1/No.2/sample and the reason.
- **A cellar sensor reading missing but shown as cold and safe** - prevention: an unpublished temperature or humidity reads "not published" with a warning and blocks the loss projection rather than guessing; recovery: the dashboard offers a manual reading or a check.
- **The cure clock restarted by a temperature change** - prevention: the cure card shows days already cured and what changing the temperature now does to the total; recovery: if the cure is already spoiled it says so and projects the storability loss instead of implying a fresh start.
- **A hire option hidden behind a disabled machine** - prevention: the gate names the requirement and keeps the hire button visible beside it; recovery: hiring is one action with its cost shown.

## Emotional experience and pacing

- **Before:** respect mixed with ambition - the most demanding crop on the farm.
- **During:** constant stewardship: blight alerts, spray windows, a careful harvest, a watched cellar.
- **After:** earned pride at a delivered contract, or a clear account of where the margin leaked.
- **Peak and ending:** the harvest with a clean bruise preview is the peak; the contract delivery from the cellar is the ending. Remove the feeling that the cellar is a safe deposit box.

## Juice and feedback moments

- **Blight alert** (level 3): the alert card pulses once and the field tints; reduced motion: static card with the leaf-wetness hours; sound: opt-in low tone.
- **Cure completes** (level 2): the 10–14 day timer closes and the storability estimate appears; reduced motion: final values; sound: none.
- **Cellar loss clock** (level 1): the 30-day projection ticks in dollars as temperature moves; reduced motion: static numbers; sound: none.

## Open questions

- How punishing should a warm cellar be before the lesson feels unfair rather than instructive?
- Do students plan the next-season plow, or only react when the card escalates?
- Is the machine gate educational, or just an obstacle before the hire option?

## Acceptance criteria

- [ ] A student can state why potatoes must be cured before storage.
- [ ] A generic planter or harvester is refused with the correct machine named.
- [ ] Blight pressure is visible and a timely spray changes the outcome.
- [ ] The cellar dashboard projects the 30-day loss and recommends an action.
- [ ] Grade US No.1/No.2/sample is explained on the lot card.
- [ ] The next-season plow appears as a real obligation.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or machine id appears on a player surface; machines read by name with the crop requirement in words.
- [ ] Cure temperature, days, cellar temperature and humidity are bounded, unit-labelled and defaulted inside their bands, and a value outside the band is explained (chilling below the cellar floor, rot above the cure ceiling) instead of silently clamped.
- [ ] The cellar dashboard shows current readings beside any new setting, projects the 30-day loss in dollars before commitment, and both cure and delivery end in receipts.
- [ ] The machine gate lists incompatible machines with a visible reason and a keyboard-reachable hire option.
- [ ] The dashboard is axe-clean, keyboard complete, and fits 360 px with 44 px targets; a missing reading reads "not published", never a safe zero.
- [ ] A test names the behaviour: a generic planter is refused with the potato planter named and the hire option offered.

## Core dependencies (out of scope)

- The blight/PVY/blackleg disease model and the cure/storability curve.
- Crop-scoped machine enforcement in the equipment catalog.
- Contract-gated settlement and potato market pricing.
- The mandatory next-season tillage rule in the engine.
