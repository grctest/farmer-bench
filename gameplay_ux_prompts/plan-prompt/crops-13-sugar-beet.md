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
| Sign the coop contract | Market desk → Contracts | Volume bounded to the field's expected tonnes, delivery window picker | Obligations and the fixed terms shown before signing |
| Pick the lifter | Lift panel → Lifter | Crop-scoped lifter picker with incompatible machines grouped and explained, plus a hire option | The lift clears only for the beet defoliator-lifter or a hire |
| Set defoliation date | Defoliation scheduler → Date | Date picker bounded to the harvest window with a frost overlay | Sugar-build trade-off and expected lift date update live |
| Clamp with cover | Clamp panel → Store | Location, cover on/off with cost, frost-protection choice | Holding days, rot risk and projected sugar/tare change before storing |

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
- The delivery ends in a receipt: tonnes delivered, sugar %, tare %, value factor, the settled check and "why this value factor" beside "Deliver another lot".
- The delivery screen shows current state beside the choice - days in the clamp, sugar and tare now, projected at the chosen slot - and the settlement line is shown as an estimate until the coop settles it, then as the settled number.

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
- The delivery ticket's sugar, tare and value factor are announced as one sentence with units, and the "why this value factor" expander is keyboard reachable and returns focus when closed.
- At 360 px the clamp dashboard and delivery ticket stack as labelled rows with no horizontal overflow, the clamp countdown reads as text plus bar, and the lifter picker targets are 44 px.

## Player mental model and learnability

- **Prerequisites:** the student has completed a contract crop and a storage lesson, and can read a delivery ticket.
- **Likely misconception:** a high value factor means a high check. The delivery ticket must show the value factor beside the coop price cap.
- **First success:** plant under the coop contract, defoliate on time, lift with the beet lifter, clamp with frost cover, and deliver a clean ticket with sugar and tare explained.
- **Teaching order:** one buyer and fixed terms, the long 1,550 GDD season, defoliation timing, lifting and tare, clamp life and frost, the value factor and settlement, the next-season plow.
- **Safe practice:** the defoliation scheduler previews the sugar trade-off and the clamp dashboard projects sugar and tare before delivery.

## Usability risks

- **Defoliating on the wrong date** - prevention: the scheduler shows the sugar-build trade-off and frost overlay before commitment; recovery: the clamp projection shows what the choice cost.
- **Frost in the clamp** - prevention: frost protection is a visible, costed choice; recovery: the dashboard shows damage and offers a salvage delivery with the discounted ticket.
- **Assuming a high value factor lifts cash** - prevention: the ticket's "why this value factor" expander shows the cap; recovery: the settlement line shows the capped price honestly.
- **Booking the wrong lifter** - prevention: the lift panel checks for beet_defoliator_lifter; recovery: the order is refused with the correct machine and a hire option.
- **The value-factor cap read as a payout promise** - prevention: the ticket shows the value factor beside the coop cap and marks the expected check as an estimate; recovery: the settlement line shows the capped price with the expander explaining why.
- **A missing sugar or tare sample treated as zero** - prevention: an unmeasured value reads "not published" and the ticket holds delivery until it is sampled; recovery: the coop screen says how to get the sample and what it costs.
- **Frost damage discovered only after the clamp is opened** - prevention: the frost alert and cover choice are costed before storing; recovery: the salvage delivery shows the discounted ticket.

## Emotional experience and pacing

- **Before:** the seriousness of a coop season - one buyer, one long commitment.
- **During:** patient summer work, then a compressed, frost-aware harvest and clamp watch.
- **After:** a clean delivery ticket, or a clear account of sugar lost in the clamp.
- **Peak and ending:** the first lift into the clamp is the peak; the delivery ticket with sugar, tare and value factor is the ending. Remove the sense that the coop is an adversary.

## Juice and feedback moments

- **Defoliation committed** (level 1): the sugar-build curve settles on the chosen date; reduced motion: the date and estimate; sound: none.
- **Delivery ticket** (level 3): sugar %, tare % and value factor count up to the settled check; reduced motion: final numbers highlighted; sound: opt-in paper tear.
- **Clamp frost watch** (level 2): the cover status flips to protected and the temperature line steadies; reduced motion: static status; sound: none.

## Open questions

- Is one buyer understandable as a cooperative rather than as a monopoly?
- Does the value-factor cap feel fair when a student sees it for the first time?
- How many clamp days are enough to teach quality decline without making delivery a panic?

## Acceptance criteria

- [ ] A student understands before planting that sugar beets are sold only through the cooperative.
- [ ] Sugar and tare are visible and explained before delivery.
- [ ] The clamp shows holding days, frost protection and quality decline.
- [ ] The value factor is explained on the delivery ticket.
- [ ] The crop-scoped lifter is enforced with a clear reason and a hire option.
- [ ] The next-season plow is a real obligation.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or machine id appears on a player surface; the lifter reads by name with the crop requirement in words.
- [ ] Contract volume is bounded to the expected tonnes, and sugar, tare and value factor are unit-labelled; the check is marked an estimate until settled.
- [ ] The delivery screen shows days in clamp, sugar and tare now and projected at the chosen slot beside the choice, and the delivery ends in a receipt.
- [ ] A missing sugar or tare sample reads "not published" and holds delivery with an explanation, never a zero.
- [ ] The clamp dashboard and delivery ticket are axe-clean, keyboard complete, and fit 360 px with 44 px targets.
- [ ] A test names the behaviour: a high value factor above the coop cap renders the capped settlement, not an uncapped check.

## Core dependencies (out of scope)

- The sugar/tare quality model and clamp storability.
- Cooperative contract settlement and the value-factor cap.
- Crop-scoped machine enforcement.
- The mandatory next-season plow rule.
