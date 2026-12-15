# Pumpkins - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-09-pumpkin.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the race at the end of the season: a field of pumpkins that must be pollinated, hand-picked with a real crew, and sold before frost or a short holding window ruins the crop.

## Goals

- Teach that pumpkins are a contract-gated, hand-harvested, pollination-critical specialty crop, not a grain.
- Make the strongest pollination effect in the game legible: bloom, pollinators, fruit set.
- Show hand harvest as real labour: crew size, hours, cost.
- Make the holding window feel urgent: 7–14 days at 10–13 °C, chilling injury below 10 °C, no grain-bin logic.
- Cover the contract gate and the direct-market fallback.

## Where it appears

- **Guided Farm:** the late-spring plan board, the flowering pollination card, the hand-harvest banner, the cool-holding card and the contract delivery screen.
- **Manual:** the Crop guide, the crew picker, the holding-space panel, the Field drawer and the action palette for plant, arrange pollination, scout, hand-harvest, hold and sell.
- **AI cockpit:** a Pumpkin job card with pollination status, labour demand, holding life and the model's contract decisions.

## Core loop

1. **Notice.** The plan board offers pumpkins only if the player has a contract or a direct outlet, and the Field card warns when frost approaches.
2. **Choose.** The player picks warm, well-drained ground, lines up a pollination contract and a hand crew, and confirms a buyer.
3. **Confirm.** The planting dialog shows the contract requirement, seed cost, expected pounds and the hand-harvest labour estimate.
4. **See.** Flowering shows pollinators at work and fruit set; the harvest window shows a frost countdown and a holding-window clock.
5. **Do next.** The player hand-picks with a crew, moves fruit into cool holding, and delivers before the holding life ends.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the pumpkin guide | Records → Crops → Pumpkins | none | Window, contract note, holding profile and labour note |
| Sign a buyer | Market desk → Contracts | Buyer, volume, price | Contract gate satisfied and delivery obligations shown |
| Plant | Field card → Plant | Field, rate, depth | Work order queued with the May 10 – Jun 10 window |
| Arrange pollination | Field card → Pollination | Provider, hives, placement | Pollinator coverage and expected fruit-set boost |
| Scout | Field card → Scout | Field | Bloom, fruit set, disease and frost risk |
| Hand harvest | Field card → Harvest | Crew size, hours | Labour cost preview and expected pounds |
| Hold | Holding panel → Cooler | Space, temperature, days | Chilling-injury risk and remaining shelf life |
| Sell or deliver | Market desk → Pumpkins | Contract, lot | Grade, bruising, holding age and net check |
| Pick a buyer | Contracts → Buyer | Buyer picker with volume left, price and delivery window per option | The contract gate clears for planting only when a buyer is signed |
| Set crew and hours | Hand harvest → Crew | Crew picker grouped by availability, hours stepper bounded to the work day | Labour cost and expected pounds update live, with unavailable workers explained |
| Set holding temperature | Holding panel → Cooler | Temperature dial bounded to the produce band with a chilling line, days stepper | Shelf life remaining and chilling-injury risk update before saving |

## Screens and panels

- **Pumpkin crop guide.** A specialty-crop card: contract-gated badge, hand-harvest badge, pollination badge and a holding-profile card (10–13 °C, 70–75% RH, 7–14 days, no chilling below 10 °C).
- **Contract gate card.** If no buyer is signed, the planting action explains that pumpkins need a contract or direct outlet and offers the market desk.
- **Pollination card.** Hive coverage, bloom status, fruit-set estimate and a warning if a spray is planned during bloom.
- **Hand-harvest dialog.** Crew size, hours, cost per acre, expected pounds and the weather window.
- **Cool-holding panel.** A shelf-life bar, temperature setting, a chilling-injury warning below 10 °C and a "days remaining" countdown.
- **Lot card.** Pounds, grade, bruising, holding age and the contract or spot channel.
- **Market desk.** Contract delivery, direct/CSA and food hub, with the contract fallback explained.
- **Empty state.** "No pumpkins yet" offers a "specialty crop, real contract" lesson.

## Feedback and consequences

- The contract gate is enforced before planting, with a plain explanation and a path to find a buyer.
- Pollination shortfall shows the fruit-set loss and the missed hive option.
- Hand harvest shows the crew cost before commitment and the actual hours after.
- Holding past the window shows a falling grade and a rotting risk; chilling below 10 °C shows injury, not preservation.
- Bruised or immature fruit earns less, with the reason on the ticket.
- The hand-harvest action ends in a receipt: crew, hours worked, labour cost, pounds picked and the round spent, with "Pick another field" beside "Done".
- The hand-harvest dialog shows crew size, hours, cost per acre and expected pounds before commitment, and the holding panel shows current temperature, days already held and shelf life left beside any new setting, so the clock never restarts invisibly.

## Progression and unlocks

- Pumpkins unlock after the player has managed a pollination-dependent crop and a contract.
- The cool-holding panel unlocks with the first specialty crop.
- Direct-market customers grow into larger contracts over seasons.
- Advanced players can compare holding versus immediate delivery.

## Failure and recovery

- **No contract:** the planting is blocked with a clear route to the market desk.
- **Frost before harvest:** the field card shows the damage and the salvage options.
- **Pollination failure:** low fruit set is explained and the late hive option shown.
- **Holding too long or too cold:** the panel shows grade loss and chilling injury and recommends delivery.
- **Contract rejection:** the reason (grade, bruising, timing) and the direct-market fallback are shown together.
- **Crew unavailable:** the work order queues with an estimated start and no charge.

## Workers and automation

- The crew picker shows workers, hours and cost; a foreman can be assigned to the hand harvest.
- Automation can alert at bloom, at frost risk and at holding-window thresholds; each rule is previewed.
- The AI cockpit can run a "contract or direct?" job comparing net returns.

## Accessibility and comfort

- The holding-window countdown is text plus a bar, never color alone.
- The crew dialog uses a plain number input with steppers and clear units.
- Temperature is shown in the player's chosen unit with the safety threshold named.
- Hand-harvest animations respect reduced motion.
- The crew picker is keyboard operable with arrow keys and disabled workers keep their reason in text; the hours field validates inline with `role="alert"`.
- At 360 px the hand-harvest dialog and holding panel stack to one column with no horizontal overflow, the holding countdown reads as text plus bar, and all steppers are 44 px.

## Player mental model and learnability

- **Prerequisites:** the student has managed a pollination-dependent crop and a contract, and knows a crew costs hours.
- **Likely misconception:** pumpkins store like grain. The holding panel must show 7–14 days at 10–13 °C and chilling injury below 10 °C, with no bin logic.
- **First success:** sign one buyer, plant, get fruit set with hives, hand-pick with a small crew and deliver inside the holding window.
- **Teaching order:** the contract gate, warm ground and planting, pollination, hand-harvest labour, cool holding and chilling injury, delivery or direct market.
- **Safe practice:** the contract and labour previews show costs before commitment, and holding versus immediate delivery can be compared without a penalty.

## Usability risks

- **Planting with no buyer** - prevention: the contract gate blocks planting with a route to the market desk; recovery: the guide offers the direct outlet path.
- **Holding too long or too cold** - prevention: the shelf-life bar and a chilling warning below 10 °C; recovery: the panel recommends delivery and shows the grade loss.
- **Underestimating hand harvest** - prevention: the dialog previews crew size, hours and cost per acre; recovery: actual hours are shown after, with the crew-queue option.
- **Trusting a contract delivery** - prevention: grade, bruising and holding age are shown before the truck leaves; recovery: a rejection shows the reason and the direct-market fallback.
- **A worker who looks available but is disabled at the crew step** - prevention: unavailable workers stay listed with the reason (injured, off shift, off today) and the default skips them; recovery: the dialog offers the next available worker or a queued start.
- **Holding days read as reset when the temperature changes** - prevention: the panel shows days already held and the shelf life left beside any new setting; recovery: if the window is already lost, it says so and recommends immediate delivery rather than implying more time.
- **A missing temperature reading treated as safe** - prevention: an unpublished sensor value reads "not published" with a warning, never a comfortable default.

## Emotional experience and pacing

- **Before:** the special-occasion energy of a late-spring specialty crop.
- **During:** a busy flowering-and-harvest stretch with frost and shelf-life clocks running.
- **After:** either a delivered contract or the scramble of a direct-market sale, both legible.
- **Peak and ending:** the first loaded hand-harvest is the peak; the contract delivery screen is the ending. Remove the feeling that holding is free.

## Juice and feedback moments

- **Fruit set** (level 3): small pumpkins appear under the bloom and the fruit-set estimate ticks up; reduced motion: a fruit icon and the number; sound: none.
- **Hand harvest** (level 2): the crew moves down the row and the pound total counts; reduced motion: the total with a row highlight; sound: opt-in soft thump.
- **Holding clock** (level 1): the days-remaining bar shrinks and turns amber; reduced motion: a static text countdown; sound: none.

## Open questions

- How much holding time should a student get to feel the window without being trapped by it?
- Is a contract required for too long, or should a direct outlet be available from the first pumpkin?
- Do players read the bruising grade, or only the final price?

## Acceptance criteria

- [ ] A student understands before planting that pumpkins need a buyer and hand labour.
- [ ] Pollination status and fruit set are visible through flowering.
- [ ] The hand-harvest dialog previews crew cost and expected pounds.
- [ ] Holding past the window or below 10 °C produces a clear, explained loss.
- [ ] A bruised or immature lot earns less with the reason shown.
- [ ] A contract rejection offers a direct-market fallback.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or worker/buyer id appears on a player surface; crews and buyers are chosen by name.
- [ ] Crew hours and hive counts are bounded, unit-labelled and defaulted, and unavailable workers carry a visible reason.
- [ ] The holding panel shows the temperature in the player's unit, the chilling threshold by name, and days held beside shelf life left; a missing reading reads "not published".
- [ ] Hand harvest shows cost and expected pounds before commitment and ends in a receipt.
- [ ] The holding countdown carries text plus bar (never colour alone), is axe-clean, and the dialogs fit 360 px with 44 px targets.
- [ ] A test names the behaviour: a holding temperature below 10 °C renders a chilling-injury warning, not a longer shelf life.

## Core dependencies (out of scope)

- The strongest-pollination yield model.
- The produce holding and chilling-injury model.
- Contract-gated settlement and direct-market pricing.
- Hand-labour capacity and crew costing in the scheduler.
