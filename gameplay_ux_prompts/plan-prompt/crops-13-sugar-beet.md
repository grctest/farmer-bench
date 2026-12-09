# Sugar beets - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-13-sugar-beet.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the cooperative rhythm of a beet farm: a long season, a crop-scoped lifter, a clamp that must be protected from frost, and a delivery ticket where sugar percentage and dirt determine the check.

## Goals

- Teach the cooperative contract: there is one buyer, the terms are fixed, and the grade is sugar versus tare.
- Make the long season and 1,550 GDD commitment legible, with a second-highest heat need and a late harvest.
- Show the clamp as a living store: 10–30 days with frost protection, quality falling over time.
- Make the crop-scoped `beet_defoliator_lifter` a real requirement and the next-season plow a real obligation.
- Explain the 0.75–1.2 value factor and why a high value factor may not lift cash if the coop price caps settlement.

## Where it appears

- **Guided Farm:** the early-spring plan board, the defoliation schedule card, the frost alert, the clamp dashboard and the coop delivery screen.
- **Manual:** the Crop guide, the machine picker, the clamp panel, the Field drawer and the action palette for plant, irrigate, weed, defoliate, lift, clamp and deliver.
- **AI cockpit:** a Sugar Beet job card with sugar/tare estimates, clamp life and the model's delivery timing.

## Core loop

1. **Notice.** The plan board offers sugar beets only with a coop contract, and the Field card shows the long season ahead.
2. **Choose.** The player commits deep, stone-free ground, a 150 lb/ac N plan and a defoliation date.
3. **Confirm.** The planting dialog shows the 4 °C soil gate, the season length and the next-season plow.
4. **See.** Roots bulk through summer; sugar and tare estimates appear; frost approaches the harvest end.
5. **Do next.** The player defoliates and lifts with the right machine, clamps with frost protection, and delivers before quality drops.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the beet guide | Records → Crops → Sugar beets | none | Window, coop terms, clamp profile, plow note |
| Sign coop contract | Market desk → Contracts | Volume, delivery window | Contract gate satisfied and obligations shown |
| Plant | Field card → Plant | Field, population, depth | Work order queued with the Mar 25 – Apr 30 window |
| Irrigate and weed | Field card → Irrigate / Weed | Amount, method | Water cost and weed-pressure effect |
| Defoliate | Field card → Defoliate | Date, machine or hire | Sugar-build trade-off and harvest readiness |
| Lift | Field card → Harvest | Lifter, speed | Root breakage/tare preview and expected tonnes |
| Clamp | Clamp panel → Store | Location, cover, frost protection | Holding days, rot risk and sugar/tare trend |
| Deliver | Coop delivery screen | Lot, delivery slot | Sugar, tare, value factor and settlement |

## Screens and panels

- **Sugar-beet guide.** A coop-only hero card ("One buyer, one contract"), a 1,550 GDD long-season strip, a clamp profile card and a plow obligation note.
- **Contract card.** Fixed 4,800¢/t terms, volume and delivery window; the gate explains that a beets planting needs a coop buyer.
- **Defoliation scheduler.** A date picker with a sugar-build trade-off, machine/hire choice and a frost-risk overlay.
- **Field card.** Stage timeline (planted → emergence → vegetative → root bulking → mature), water/nitrogen stress, sugar estimate, tare estimate and frost risk.
- **Lift panel.** Expected tonnes, root breakage, tare, and a machine-scope check for the defoliator-lifter.
- **Clamp dashboard.** Days held, temperature and cover, frost-protection status, projected sugar and tare change, and a "deliver now" recommendation.
- **Delivery ticket.** Sugar %, tare %, value factor, grade US No.1/No.2/sample and the settled check with a "why this value factor" expander.
- **Next-season plow card.** A scheduled obligation in the autumn plan.
- **Empty state.** "No sugar beets yet" offers a "coop season" lesson.

## Feedback and consequences

- The contract gate blocks planting with a plain explanation and a route to the coop.
- Defoliation timing shows the sugar trade-off before commitment.
- Clamp days show sugar falling and tare rising; frost protection is a visible choice with a cost.
- The value factor is explained, and the settlement shows the capped price honestly if it caps.
- Root breakage and stones raise tare, with the cause named.

## Progression and unlocks

- Sugar beets unlock after the player has completed a contract crop and a storage lesson.
- The clamp dashboard unlocks at the first beet harvest.
- The defoliation scheduler unlocks with the sugar lesson.
- Advanced players can compare delivery dates across the clamp window.

## Failure and recovery

- **No coop contract:** planting is blocked with a route to the market desk.
- **Frost in the clamp:** the dashboard shows damage, a salvage delivery and the discounted ticket.
- **Overlong clamp:** sugar loss and tare gain are projected and a delivery is recommended.
- **Wrong lifter:** the order is refused with the correct machine and a hire option.
- **Rejected delivery:** the grade reason, the lower-grade delivery and the feed diversion are shown.
- **Missed plow:** the obligation card escalates before next planting.

## Workers and automation

- The crop-scoped lifter and a hired defoliator appear as machine/contractor cards.
- Automation can monitor clamp temperature and alert on frost or rot risk.
- The plow obligation can be scheduled as a standing task.
- The AI cockpit can run a "deliver now or hold?" job on a clamp lot.

## Accessibility and comfort

- Sugar and tare are shown with units and explained in plain language.
- The clamp countdown is text plus bar, not color alone.
- Machine gates explain themselves.
- Charts have table alternatives and respect reduced motion.

## Acceptance criteria

- [ ] A student understands before planting that sugar beets are sold only through the cooperative.
- [ ] Sugar and tare are visible and explained before delivery.
- [ ] The clamp shows holding days, frost protection and quality decline.
- [ ] The value factor is explained on the delivery ticket.
- [ ] The crop-scoped lifter is enforced with a clear reason and a hire option.
- [ ] The next-season plow is a real obligation.
- [ ] Every irreversible action has a preview and a confirmation.

## Core dependencies (out of scope)

- The sugar/tare quality model and clamp storability.
- Cooperative contract settlement and the value-factor cap.
- Crop-scoped machine enforcement.
- The mandatory next-season plow rule.
