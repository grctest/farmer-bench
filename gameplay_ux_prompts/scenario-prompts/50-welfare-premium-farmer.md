# Welfare-premium farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/50-welfare-premium-farmer.md`. Focus: the Guided Farm experience of a welfare-certified seller - care ledgers, humane stocking, gentle transport and documented husbandry that earns the top band.

## Player fantasy

You are the farmer a buyer trusts with the top label. Not because you ticked a box, but because your animals are fed, bedded, handled calmly, moved gently and recorded honestly. Your reward is a premium - and the quieter reward of a herd that does not fight you. You want to feel the standard as a daily practice, not a certificate on the wall: a full care ledger, a paddock that has rested, a transport log you are not ashamed of, and a price that reflects it.

## Goals

- **Read the welfare state**: herd and farm scores, bands, premium multipliers, care ages, neglect flags, housing and transport readiness on one screen.
- **Keep care current**: record feed, water, bedding, cleaning, vaccination, deworming, foot trim, shearing, inspection, vet and disposal - with intervals, coverage and gaps visible.
- **House humanely**: capacity, barn headroom, fence and water gates, 21-day paddock rest, residual limits and stocking density - the actual inputs to welfare.
- **Handle gently**: calving assistance, routine procedures and shearing with dystocia risk, skilled operators and paid complications shown.
- **Transport carefully**: see the condition and hours a load will use, the mortality and shrink risk, and the price effect on each outlet.
- **Settle the premium**: know which outlet pays the welfare multiplier, which applies a processor floor, and which ignores the standard entirely.
- **Prove the year**: reconcile care, housing, transport and treatment against premium cash, blocked sales, mortality and NAV.

## Where it appears

- **Guided Farm:** a Herd card and a Welfare Desk screen with Score, Care, Housing, Husbandry, Transport, Premium and History tabs; a welfare band meter on the herd tile; suggestion cards ("Herd is 10 days since foot trim - gangrene risk"); journal lines and inbox results.
- **Manual:** the animal-care and workforce tool groups (`get_welfare_report`, `husbandry_task`, `manage_workforce`, `get_herd_guide`) with herd, pen and duty pickers - brief here.
- **AI cockpit:** a welfare view of calls, band deltas, transport settlements and rejected-call codes - brief here.

## Core loop

1. **Notice** the Welfare tile: band, premium multiplier, care overdue, stocking pressure, transport readiness.
2. **Choose** one action: do a care task, move animals, trim feet, shear, call the vet, plan a load.
3. **Confirm** after a preview that names cost, animals, band effect and the premium at stake.
4. **See** the result: the band and score move, the care ledger updates, the premium line changes, the journal records it.
5. **Plan** the next care interval or the next sale on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read welfare | Welfare Desk > Score | Herd | Band, score factors, care ages, neglect flags, premium |
| Do a care task | Welfare Desk > Care | Task (feed, bed, clean, vaccinate, trim...), herd | Records care with interval and coverage |
| Roster care | Welfare Desk > Care > Crew | Roster, round, gaps | Assigns standing care and shows duty gaps |
| House / move | Welfare Desk > Housing | Housing, pen, pasture, head | Sets capacity and grazing within welfare inputs |
| Rotate pasture | Welfare Desk > Housing | Paddock | Applies 21-day rest and residual rules |
| Assist calving | Welfare Desk > Husbandry | Dam | Shows dystocia risk and the skilled immediate path |
| Shear / trim | Welfare Desk > Husbandry | Mob | Annual wool guard, shearing relief, foot trim |
| Plan transport | Welfare Desk > Transport | Outlet, head, hours, condition | Shows the condition and hours used, shrink, mortality and price |
| Sell / cull | Welfare Desk > Premium | Head, outlet | Posts the welfare multiplier or processor floor and the net |

- **Care task:** task and herd are pickers with the interval and last-done date on each row; crew are chosen from available hands, and unavailable hands stay listed, grouped, with the reason written.
- **Transport plan:** outlet, head, hours and condition are bounded; hours are derived from distance and shown against the limit, and head defaults to the lot's count.
- **Sell / cull:** the outlet is a picker that states whether it pays the multiplier, applies a floor or ignores welfare, with the net for the same lot on every row.

## Screens and panels

- **Welfare header:** herd band, score, premium multiplier, care overdue count, stocking pressure, transport readiness, certification flag.
- **Score:** the band meter with each contributing factor (care, housing, health, handling) and a trend.
- **Care:** a ledger calendar per task with last done, interval, next due, coverage, and a gap list; crew roster beside it.
- **Housing:** capacity bar, headroom, fence and water chips, paddock map with rest days, residual and stocking density.
- **Husbandry:** calving watch with dystocia risk, procedure cards with skill and complication, shearing card with the annual guard.
- **Transport:** a load planner with head, average weight, hours, condition, expected shrink and mortality risk, and the price effect per outlet.
- **Premium:** an outlet comparison table - welfare multiplier, processor floor, or none - with the net for the same lot.
- **Empty state:** "No herd yet. Buy animals and start the care ledger; the welfare band follows the care you record."

## Feedback and consequences

- **Before commitment:** care cost, band effect, housing capacity, procedure risk, transport shrink and mortality, premium at each outlet.
- **After commitment:** journal in plain language ("Bedded Pen 2; care age reset to 0; band 4 -> 4"), inbox with a link to the herd, cash and score deltas.
- **Warnings:** care overdue, neglect risk, overstocked, paddock not rested, lameness, dystocia watch, transport hours too long, premium at risk.
- **Never hide:** which outlets actually pay the premium, the processor welfare floor, or the difference between a welfare label and a price.
- **In-dialog receipt:** each care round, transport and sale ends on a receipt - the band delta, the premium line marked estimate or settled, the cash and the next care date - with a "Do another".
- **Deal visible before commitment:** the sale dialog marks the premium estimate until the ticket settles it; the transport planner shows shrink, mortality risk and price effect per outlet before the load is booked.

## Progression and unlocks

- **New player:** "Do your first care round" -> "Rest a paddock 21 days" -> "Sell a lot at the premium".
- **Mid game:** crew rostering, transport planning, certification.
- **Later:** high-band certification, direct-market buyers, multi-herd welfare comparison.
- **Daily shape:** care is the rhythm; the band is the long arc; the premium is the payoff.

## Failure and recovery

- "Care is overdue: 10 days since foot trim." -> Do the task.
- "The herd is overstocked; condition and welfare are falling." -> Move animals.
- "This paddock has rested 8 of 21 days." -> View rest.
- "The load would exceed the maximum transport hours." -> Split the load or choose a closer outlet.
- "This outlet does not pay the welfare premium." -> Compare outlets.
- "The welfare band is below the minimum standard; this sale is refused." -> View the failing factors.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Care tasks, muster and transport are work orders; the crew panel shows who is assigned, hours, and the gaps when nobody is free.
- A `run_round` automates a care sweep but still records each task; a gap is shown, not hidden.
- The plan queue stages "muster, trim, weigh, load, sell".

## Accessibility and comfort

- Full keyboard path: map -> Welfare tile -> tab -> task -> dialog -> confirm; focus trapped and restored.
- No color-only band or risk: the band has a number, a word and an icon.
- Units everywhere: "head", "AU/ha", "cm residual", "hours", "% shrink", "$/head", "days rest".
- The band trend and stocking chart have text summaries and table toggles.
- Reduced motion removes the band meter animation; the numbers are final.
- 8th-grade copy; band, premium multiplier, AU/ha, residual, shrink and dystocia are explained on first use.
- At 360 px the care ledger, paddock map and outlet table stack without horizontal overflow; roster controls and steppers keep 44 px targets, and axe reports no serious/critical violations with the care dialog open.
- Band, risk and premium state are in the accessible name as words ("band 3 of 5, premium x1.08"), not only a meter colour.

## Player mental model and learnability

- **Prerequisites:** animals need care and space; welfare is a condition, not a sticker; a rested paddock regrows; transport stress costs weight and sometimes lives.
- **Likely misconception:** a welfare label automatically raises every price. The Premium tab must compare outlets and show which one actually pays the multiplier, which applies a floor, and which ignores it.
- **First success:** completing a care round and seeing the band hold or rise.
- **Teaching order:** care -> housing -> husbandry -> transport -> premium -> certification.
- **Safe practice:** practice mode with a small herd; a transport load can be previewed; a sale can be cancelled before confirm.

## Usability risks

- **A completed task is read as a premium** - prevention: the care row shows done, but the band and the outlet premium are separate; recovery: the Score tab shows the factors.
- **The welfare label is assumed to gate every outlet** - prevention: each outlet shows whether it uses the multiplier, the floor or nothing; recovery: the premium comparison table.
- **Transport hours are underestimated** - prevention: the load planner computes hours from distance and shows the limit; recovery: split the load.
- **Overstocking creeps in** - prevention: the capacity bar and pressure chip are always visible; recovery: move animals with a preview.
- **Trust risk - the premium is shown before the sale settles** - prevention: the premium line is marked estimate on the plan and settled on the ticket; recovery: the settled ticket.
- **A care task looks done but was skipped for an unavailable hand** - prevention: the roster shows the gap and the skipped row, never a silent reassignment; recovery: assign another hand or reschedule.
- **An outlet that ignores welfare is ranked by headline price** - prevention: the comparison names each outlet's treatment of the standard beside its price; recovery: the net column for the same lot.

## Emotional experience and pacing

- **Before:** pride and a sense of duty - the animals depend on a routine.
- **During:** steady care with small worries - a lame ewe, a paddock not rested, a load that is too long.
- **After:** satisfaction when the premium posts; discomfort when a welfare audit fails.
- **Peak and ending:** the first premium sale is the peak; the certification recap is the ending - show the band, the care coverage and the money. Remove moralizing: failures are information, not shame.

## Juice and feedback moments

- **Care round complete** (level 1): the ledger rows stamp done and the band meter settles; reduced motion: static stamps; sound: a soft pen tick, opt-in.
- **Premium sale** (level 3): the multiplier line lights and the net counts to the settled value; reduced motion: final ticket; sound: a warm coin settle, opt-in.
- **Paddock rested** (level 2): the paddock card turns ready after 21 days; reduced motion: static ready badge; sound: none.
- **Transport delivered** (level 2): the load card stamps delivered with shrink and mortality; reduced motion: static card; sound: a low truck door, opt-in.

## Open questions

- Should welfare be a single band or a set of standards (housing, handling, transport) with separate premiums?
- How much of the premium should be visible before the sale, and how much is discovered?
- Is the processor floor a fair second path or a trap?
- Can a student feel the difference between a label and a practice in a short season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The welfare band shows its contributing factors and trend.
- [ ] Care tasks show intervals, coverage and gaps.
- [ ] Housing shows capacity, rest days, residual and stocking density.
- [ ] Transport shows the condition and hours actually used, shrink and mortality risk.
- [ ] The premium screen distinguishes the welfare multiplier, the processor floor and outlets that ignore the standard.
- [ ] A welfare rejection names the failing factors and the recovery.
- [ ] Care and premium post once, with no repeated shearing or care credit.
- [ ] Herds, tasks, outlets and crew are pickers; no raw id or tool name appears on the Welfare Desk.
- [ ] Head, hours and condition are bounded, unit-labelled and defaulted from the lot; the transport limit is shown before booking.
- [ ] The sale comparison states per outlet whether it pays the multiplier, applies a floor or ignores welfare, and the premium is marked estimate until settled.
- [ ] A skipped care task is visible with its reason, not silently reassigned.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the estimate-to-settled premium transition.

## Core dependencies (out of scope)

- Welfare scoring, band thresholds, premium multipliers, stocking penalties and transport effects are engine models; the UI displays their outputs.
- Processor minimums, outlet rules and animal prices are catalog/engine truth.
- The sale gate, care ledger and paddock rest are engine rules; the UI surfaces the state and the reason.
- If the engine cannot attribute a premium to a lot, the ticket says "no welfare premium applied" rather than implying one.
