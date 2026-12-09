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

## Acceptance criteria

- [ ] A student understands before planting that pumpkins need a buyer and hand labour.
- [ ] Pollination status and fruit set are visible through flowering.
- [ ] The hand-harvest dialog previews crew cost and expected pounds.
- [ ] Holding past the window or below 10 °C produces a clear, explained loss.
- [ ] A bruised or immature lot earns less with the reason shown.
- [ ] A contract rejection offers a direct-market fallback.
- [ ] Every irreversible action has a preview and a confirmation.

## Core dependencies (out of scope)

- The strongest-pollination yield model.
- The produce holding and chilling-injury model.
- Contract-gated settlement and direct-market pricing.
- Hand-labour capacity and crew costing in the scheduler.
