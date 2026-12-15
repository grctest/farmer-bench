# Consequence audit: sugar beet - gameplay UX prompt

> Adapted from `prompts/consequences/crops/13-sugar-beet.md`. Focus: the Guided Farm experience of a beet crop from the planting window through defoliation, lift quality, clamp holding and the cooperative's sugar-and-tare verdict.

## Player fantasy

You grow sugar beets for the cooperative, where the price is decided by two numbers you can influence but never argue with: sugar and tare. You want to feel the whole chain - the freeze that catches roots still in the ground, the clamp that quietly burns sugar, the tare that climbs when a lifter breaks roots - and to decide, with the cost in front of you, whether protecting the clamp is worth it.

## Goals

- **See the baseline:** field id, stage and GDD toward 1,550 at 4.4/30 °C, soil tare estimate, defoliation and lifter work orders, clamp lots, plow obligation, coop contract and opening NAV.
- **Name the trigger:** planting outside Mar 25-Apr 30, skipping defoliation, binding a generic lifter, leaving roots past the first hard freeze, holding a clamp past 30 days or unprotected, delivering a low-sugar/high-tare lot.
- **Feel the first effect:** crusting, a GDD shortfall, root breakage, tare rise, sugar loss, freeze injury, clamp temperature drift.
- **Watch it compound:** sugar sliding inside 11-21%, tare climbing inside 4-20%, the 0.75-1.2 value factor moving, rot spreading between clamp lots.
- **See it spread:** frost and rot across neighbouring clamp lots, rough lifting raising tare for the whole delivery, a rejected lot going to feed.
- **Find it again after the year boundary:** failed stand, rotation pressure, clamp state, sample lots, plow obligation and receivables.
- **Act on the first warning:** defoliation timing, frost forecast, harvest window, lift quality, clamp days and temperature - each before irreversible loss.
- **Recover at a real cost:** replant, re-schedule defoliation, careful re-lift, pay to protect the clamp, sort, divert to feed, plow.
- **Face the coop:** no bypass; the same sugar and tare truth at contract and fallback. If a value factor above 1 would raise cash, show only the settled ticket, never a promise.
- **Reconcile:** seed, N, fuel, clamp, freight, tare/shrink, cash, receivables, liabilities and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk beet card (stage, GDD, defoliation, frost risk), the clamp board (days held, temperature, protection, sugar and tare estimates), the lift dialog, and the coop delivery gate with its sample verdict.
- **Manual:** the planting, defoliation, lifting, clamp and selling tool groups - brief.
- **AI cockpit:** stand, clamp and delivery views with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the beet card: GDD, defoliation state, frost risk, lifter binding, clamp days and temperature.
2. **Choose** the next action: defoliate, lift, protect the clamp, sort, deliver or divert.
3. **Confirm** with the cost, the expected sugar/tare effect, and what happens if frost arrives first.
4. **See** the state change, the journal line, and the updated clamp or contract position.
5. **Review** the consequence: did sugar hold and tare stay low, or is the lot already discounted?

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field card > Plant | Seed, planter | Starts the stand inside Mar 25-Apr 30 |
| Defoliate | Field card > Work | `beet_defoliator_lifter`, timing | Prepares the lift; mistiming costs grade |
| Lift | Field card > Harvest | Lifter, crew | Creates clamp lots with tare and breakage |
| Protect clamp | Clamp > Protect | Lot, paid service | Raises frost protection; charged once per lot |
| Sort / re-lift | Clamp > Lot | Lot | Reduces rot and tare at a labour cost |
| Deliver | Clamp > Deliver | Coop contract, lot | Quotes sugar, tare and value factor |
| Divert to feed | Clamp > Dispose | Outlet | Clears the lot and keeps the liability honest |
| Plow | Field card > Plow | - | Ends the field and satisfies the rotation obligation |

- **Control specifics:** clamp protection is one confirmed paid action per lot with its price and projected loss shown together; defoliation timing is a date picker inside the window with the tare effect previewed; lifter and lot are pickers, and the delivery outlet is fixed by contract with the fallback shown.
- **Bounds, units and defaults:** the lift date defaults inside the frost-safe window; sort labour is bounded per lot; every value shows its unit (t, %, days, °C, $) with a stable decimal precision.

## Screens and panels

- **Field header:** stage, GDD out of 1,550, planted day, final planting day 130, defoliation state, lifter binding, frost risk, clamp lots.
- **Defoliation card:** the timing window, the work order, and how late defoliation changes lift and tare.
- **Clamp board:** lot ids, days held inside the 10-30 day window, temperature, frost protection on or off, sugar estimate, tare estimate, rot.
- **Delivery gate:** contract status, sugar %, tare %, value factor, sample refusal, fallback outlet.
- **Empty state:** "No beets yet. Plant in the spring window; a lifter and a clamp turn roots into a delivery."

## Feedback and consequences

- **Before commitment:** defoliation and lift hours, the clamp-protection price against the projected sugar loss, and the delivery quote with its sugar and tare basis.
- **After commitment:** the journal line, the changed clamp state, and the cash or receivable posting.
- **Warnings:** frost in the forecast, clamp day 28, clamp above its safe band, tare climbing, sugar falling, the coop will sample the lot.
- **Never hide:** the tare dock, the sample refusal, the value-factor cap, or the fact that a protected clamp still loses some sugar.
- **Deal before commitment:** the protection dialog shows the price against the projected sugar loss at the current clamp temperature and days, the round cost and cash before → after; the delivery preview shows sugar, tare and the value-factor band before Confirm.
- **In-dialog receipt:** the lift, protect and delivery dialogs keep a receipt - tonnes, tare, sugar, the protection posting, the coop ticket - with "Do another".

## Progression and unlocks

- **New player:** plant on time, defoliate, lift and deliver one clean lot.
- **Mid game:** decide when to lift against frost, and whether to pay for clamp protection.
- **Later:** contract beet, multi-lot clamps, rotation planning and the mandatory plow.

## Failure and recovery

- "Roots are still sizing and the first hard freeze is three days out." -> Lift now, or accept frost injury.
- "Defoliation was skipped. The lifter will struggle and tare will rise." -> Defoliate late with the penalty shown.
- "The clamp has been held 31 days. Sugar loss is accelerating." -> Deliver or protect.
- "The clamp is unprotected and the night will drop below freezing." -> Protect the clamp.
- "The sample shows low sugar and high tare. The coop will not pay the contract." -> Deliver on fallback or divert to feed.
- "The lot is frozen and rotting at the edge." -> Sort, divert, and see the liability post once.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Defoliation and lifting are machine-scoped work orders; the crew panel shows the lifter binding and any downtime.
- Clamp protection is a paid job with its own confirmation and receipt.
- The plan queue can stage defoliate -> lift -> protect -> deliver, with each step's cost visible.

## Accessibility and comfort

- Keyboard path: field list -> beet card -> clamp -> delivery gate.
- Sugar, tare, value factor and temperature are tabular with units and a stable decimal precision.
- Frost and rot are icon plus text, never colour alone.
- Reduced motion for the clamp temperature trace; no flashing on a freeze warning.
- Plain copy for tare, sample and value factor, with a first-use tooltip.
- **Mobile and a11y gates:** the clamp board and delivery gate fit 360 px without horizontal overflow; day controls and the protect button are 44 px targets; axe reports no serious or critical violations at the delivery gate; sugar and tare use stable decimals with units in the accessible name ("Sugar, 17.2 percent").

## Player mental model and learnability

- **Prerequisites:** beets go to a cooperative; sugar and dirt both affect what the load pays; roots can freeze and rot.
- **Likely misconception:** "Heavier roots mean more money." Tare and sugar decide, so the clamp card must show that a heavy, dirty load can pay less than a clean one.
- **First success:** delivering one lot that clears the contract's sample line.
- **Teaching order:** planting window -> defoliation -> lift and tare -> clamp holding -> frost -> coop grade -> feed diversion.
- **Safe practice:** practice field with a small clamp; delivery is previewed and reversible before the ticket.

## Usability risks

- **Tare is misread as weight** - prevention: label it "dirt and tops" next to the tonnes; recovery: sorting shows the tare change.
- **Clamp protection looks optional or decorative** - prevention: show projected sugar loss versus the protection price at the current temperature; recovery: pay and watch the loss slow.
- **A value factor above 1 reads as a guarantee** - prevention: the quote is labeled an estimate and capped at settlement; recovery: the ticket shows the settled value.
- **A coop refusal reads as a bug** - prevention: the refusal names the sugar and tare thresholds and the fallback; recovery: feed diversion or fallback sale.
- **The value factor above 1 is read as a promise** - prevention: the quote is labelled an estimate and capped at settlement; recovery: the ticket shows the settled value.
- **A clamp lot with no temperature reading reads as safe** - prevention: the board shows "temperature unavailable", never a blank or 0 °C; recovery: the next sensor read fills it and the history notes the gap.

## Emotional experience and pacing

- **Before:** contract confidence at planting.
- **During:** the wait at the clamp, the nightly frost watch.
- **After:** the weighbridge verdict - satisfaction or a hard accounting.
- **Peak and ending:** the delivery ticket is the peak; the empty clamp and plowed field are the ending. Remove helplessness at the scale.

## Juice and feedback moments

- **Defoliation pass** (level 1): rows strip and the field card updates; reduced motion: static state; sound: none.
- **Lift begins** (level 2): tonnes tick into the clamp card and a tare chip appears; reduced motion: final count; sound: a low mechanical hum, opt-in.
- **Clamp protection purchased** (level 2): the frost icon settles and the sugar-loss projection drops; reduced motion: static; sound: one soft latch.
- **Coop ticket** (level 3): sugar, tare and the value factor land on one ticket with the net; reduced motion: final ticket; sound: a quiet stamp.

## Open questions

- Should the player see the exact value factor before delivery, or only a band until the ticket?
- Is the clamp one pooled lot or several, and how should shared rot risk be shown?
- How punitive should a missed defoliation be compared with a late lift?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] GDD and frost risk are visible before the roots are lost.
- [ ] Clamp days and temperature are shown with a sugar-loss projection.
- [ ] The protection price is shown against the projected loss before purchase.
- [ ] Every outlet consumes the same sugar and tare truth; no relabel lifts a sample lot.
- [ ] Feed diversion posts once and leaves no saleable lot.
- [ ] Clamp state, rotation pressure and the plow obligation survive the year boundary.
- [ ] Protection is one confirmed paid action per lot with its receipt and no repeat charge.
- [ ] The delivery quote is labelled an estimate, shows the value-factor band and never promises above the settled cap.
- [ ] A clamp lot without a temperature reading shows "unavailable", never 0 °C.
- [ ] The protect dialog shows the price against projected sugar loss before Confirm.
- [ ] The clamp board and delivery gate are 360 px overflow-free and axe serious/critical clean.

## Core dependencies (out of scope)

- The sugar, tare and value-factor models are engine calibration; the UI displays them.
- The 10-30 day clamp window and protection path are engine rules.
- Coop terms and fallback are catalog truth; settlement is engine settlement.
