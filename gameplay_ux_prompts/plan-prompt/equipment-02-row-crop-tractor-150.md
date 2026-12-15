# Row-crop tractor (150 hp) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-02-row-crop-tractor-150.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The utility tractor got you started; this is the workhorse that lets you plant and cultivate serious acres. The fantasy is stepping up: a bigger machine, a bigger implement, and a season that finally fits in the window - as long as you keep it fed, serviced and out of the mud.

## Goals

- Make the upgrade decision clear: what 150 hp unlocks that 75 hp cannot pull.
- Show the cost of waiting: a 7-day lead means ordering before you need it.
- Teach the operating rhythm on a bigger machine: 250 L tank, 14 L/h, wear, service, calibration.
- Make field conditions and implement pairing matter.
- Keep resale and NAV honest on a high-value asset.

## Where it appears

- **Guided Farm:** a Machinery Shop card ("Row-crop tractor - 150 hp") with an "unlocks 150/200-hp implements" badge, a Holdings card, and an upgrade checklist.
- **Manual:** machinery list, machine detail, work-order binding, calibration, refuel, repair and auction.
- **AI cockpit:** acquisition, configuration, service and sale calls with the cash and NAV trail.

## Core loop

1. **Notice:** the Shop card shows the power tier, the implements it unlocks, and the 7-day lead.
2. **Choose:** buy new, used or lease, and order early enough for the season.
3. **Confirm:** total cost, delivery date, condition, and NAV impact.
4. **See:** the tractor arrives in Holdings with fuel, hours and service countdown.
5. **Next:** pair it with a T2 implement, run the field plan, and maintain it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy new / used / lease | Shop card | Option, confirm | Order placed with lead time |
| Track delivery | Holdings "On order" | - | Arrival countdown |
| Attach implement | Machine card | Implement | Bound configuration |
| Run field plan | Work order | Field, plan | Crop outcome, fuel and wear |
| Refuel | Machine card | Litres | Tank filled from yard supply |
| Calibrate | Calibration panel | Kind | Interval reset |
| Repair / service | Machine card | Option | Condition restored, downtime |
| Sell / auction | Holdings | Direct or auction | Net proceeds and NAV update |

- **Order form:** the acquisition option is a radio group with price, condition and the 7-day delivery date on each; refuel litres default to the 250 L tank fill and are bounded by it with an L unit chip; the implement picker lists T2 items first and marks over-tier ones with the reason.
- **Delivery and sale:** the on-order card shows delivery date, deposit and cancel terms as read-only facts behind one confirming Cancel action, and the auction relist fee is a bounded number defaulting to none.

## Screens and panels

- **Shop card:** "T2 - 150 hp", transport operation, $70,000 new / $36,750 used / $1,575 lease, 7-day lead, "powers 150/200-hp implements".
- **Upgrade compare:** 75 hp vs 150 hp in power, tank, burn, implement ceiling and price, so the upgrade is a reasoned choice.
- **On-order card:** delivery date, deposit, cancel terms.
- **Machine card:** condition ring, hours, fuel, service countdown, calibration chip, attached implement, bound work orders.
- **Job preview:** trafficability, mud/frost wear multiplier, fuel range, hours estimate and expected outcome.
- **Refuel dialog:** yard tank, litres, per-litre price with delivery and bulk lines.
- **Repair dialog:** quote, downtime, parts, express vs yard.
- **Auction card:** hammer estimate, 3% commission, transport, relist fee, lien state, net estimate.

## Feedback and consequences

- **Before purchase:** the delivery date is prominent - "Order now, arrives in 7 days" - so the lead is a planning fact, not a surprise.
- **Before a job:** mud and frost warnings with the wear multiplier explained.
- **After a job:** fuel, hours, wear and the work outcome.
- **Breakdown:** out-of-service banner, readiness days, repair action, contractor fallback.
- **Sale:** net proceeds and NAV delta shown before listing.
- **Deal before commitment:** the order confirm shows the delivery date against the crop windows it overlaps, plus total cost and NAV impact, before the deposit is paid.
- **Receipt stage:** order, delivery, refuel and auction each end on a receipt inside the dialog - deposit, balance, NAV delta or net proceeds - with "Back to Holdings".

## Progression and unlocks

- Appears after the player has run the starter tractor for a season, framed as the next rung.
- T2 implements unlock alongside it.
- Precision calibration and the plan queue grow with the larger acreage.
- The 300-hp tractor is teased as the next tier once this one is productive.

## Failure and recovery

- Over-tier implement: refused with "needs a T3 tractor" and a Shop link.
- Delivery too late for the season: warned at order time with the window overlap.
- Empty tank, grounded field, overdue calibration, breakdown, lien-blocked sale: each with a specific reason and a next tool.
- Rejected jobs roll back without consuming fuel, hours or cash.

## Workers and automation

- Work orders bind an operator; a contractor fallback is quoted when the tractor is out of service.
- The advisor can flag "order now for spring planting"; the copilot can draft the purchase for approval.

## Accessibility and comfort

- All gauges have text values; warnings are icon + text.
- Keyboard route from Shop to compare to confirm, and from machine card to job preview.
- Tabular numbers, AA contrast, reduced-motion support.
- The upgrade compare and order planner fit 360 px with no horizontal overflow; the option radios and confirm buttons are at least 44 px targets.
- Axe reports no serious or critical violations in the order dialog; the delivery line's accessible name includes the date ("arrives 12 April, 7 days"), matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student has run the starter tractor for a season and knows work orders, fuel and service.
- **Likely misconception:** a bigger tractor is just faster. The upgrade compare must show the implement ceiling, tank and burn, not only horsepower.
- **First success:** order the 150 hp early enough, pair it with a T2 implement, and finish a field plan inside its window.
- **Teaching order:** the power tier and unlocked implements, the 7-day lead, the operating rhythm (250 L tank, 14 L/h), pairing, mud and frost wear, service and calibration, resale and NAV.
- **Safe practice:** the job preview shows fuel range, wear multiplier and expected outcome before the work order runs.

## Usability risks

- **Ordering too late for the season** - prevention: the delivery date is prominent at purchase and the season overlap is warned; recovery: the on-order card shows the countdown and cancel terms.
- **Pairing an over-tier implement** - prevention: the machine card lists the T2 ceiling; recovery: the refusal names "needs a T3 tractor" with a Shop link.
- **Running a muddy or frosty field** - prevention: mud/frost warnings precede the job with the wear multiplier; recovery: a rejected job rolls back without consuming fuel, hours or cash.
- **Trusting an auction estimate** - prevention: the auction card itemizes commission, transport, relist fee and lien; recovery: net estimate is shown before listing and the NAV delta after.
- **The 7-day lead read as instant** - prevention: the delivery date sits beside the price on every option and the order confirm repeats it; recovery: the on-order card counts down and cancel terms are shown.
- **A refuel field that accepts more than the tank** - prevention: litres are bounded to 250 L and clamp on blur with a message; recovery: the value resets to tank capacity.

## Emotional experience and pacing

- **Before:** ambition - the step up from the utility tractor.
- **During:** capable, busy work; the bigger machine should feel like more responsibility, not just more speed.
- **After:** the satisfaction of a season that finally fits.
- **Peak and ending:** the first completed large field plan is the peak; the auction or year-end NAV review is the ending. Remove the feeling that the upgrade solved everything by itself.

## Juice and feedback moments

- **Tractor delivered** (level 3): the machine rolls into Holdings and the on-order card closes; reduced motion: the card appears with its details; sound: opt-in engine idle.
- **Field plan completes** (level 2): the field outcome, fuel and hours post together; reduced motion: the same summary; sound: none.
- **Breakdown** (level 1): the out-of-service banner appears with readiness days and the contractor fallback; reduced motion: same; sound: none.

## Open questions

- Is the 7-day lead long enough to teach planning without blocking a first season?
- Does the compare sheet make the 150 hp step feel earned, or obvious?
- How much service downtime is instructive before it is just annoying?

## Acceptance criteria

- [ ] A student can acquire the tractor and see when it arrives without reading JSON.
- [ ] The upgrade comparison explains what the extra horsepower unlocks.
- [ ] The 7-day lead is visible at purchase and in Holdings.
- [ ] Implement pairing enforces the power tier with a helpful message.
- [ ] Mud and frost warnings precede field work.
- [ ] Repair and sale previews show net cash and NAV.
- [ ] State persists across save and year boundary.
- [ ] The acquisition options each show price, condition and delivery date, and the 7-day lead is repeated in Holdings.
- [ ] Refuel litres are bounded by the 250 L tank, unit-labelled and default to a full tank.
- [ ] The order confirm shows the season-overlap warning before the deposit is paid.
- [ ] The order and auction receipts stay in the dialog with NAV deltas.
- [ ] The order planner at 360 px has no horizontal overflow and no serious or critical axe violations.

## Core dependencies (out of scope)

- Lead times, prices and used condition are catalog/server values.
- Wear, fuel, service and breakdown are engine mechanics.
- Auction settlement and lien rules are server-side.
- The catalog speed governing only switch travel (not field work) is a core detail the UI can only label honestly.
