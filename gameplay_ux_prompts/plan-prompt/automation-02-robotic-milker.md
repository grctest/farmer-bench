# Robotic milker - gameplay UX prompt

> Adapted from `prompts/plan-prompt/automation-02-robotic-milker.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Make the big dairy investment: a robot that milks the herd while you sleep. The fantasy is round-the-clock milking with a lower labour bill - and the tension is the enormous price tag and the upkeep that never stops.

## Goals

- Present an 18,000,000¢ capital decision with a clear payback story: 4 h/day of milking labour saved, 1.5 h/day still needed.
- Show exactly what the robot does: it marks the herd milked for the day. Milk itself still comes from the milking path - the UI must not claim the robot mints milk.
- Teach upkeep: 6 kW load, condition wear every night, a 900,000¢ service, and a worn robot that stops.
- Make the rule binding real: `set_milking` is the milker's rule, and the player can see when it is bound and when it is not.
- Keep the manual milking action available so a power cut or a broken robot never strands the herd silently.

## Where it appears

- **Guided Farm:** a Dairy barn machine slot, an Automation card, a "Milking covered today" chip on the herd, and service/power alerts.
- **Manual:** operations tools for buying, binding `set_milking`, servicing, selling and checking status; the dairy milking tool remains separate.
- **AI cockpit:** the model's purchase, binding, service and outage-response calls with the nightly outcome.

## Core loop

1. **Notice** the milker card: condition, power, rule bound, last milked day, and the herd's milking status.
2. **Choose** - buy, bind `set_milking` to the dairy herd, service, sell, or milk manually.
3. **Confirm** the purchase with a payback panel (capital, upkeep, hours saved, current milking labour cost).
4. **See** the nightly log: "Robotic milker milked the dairy herd - missed milkings 0" or "did not run: no power".
5. **Verify** the milk check and tank, because the robot stamps the day but the milk still flows through the dairy path.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy robotic milker | Machinery > Automation | Confirm | Posts 18,000,000¢ capital and cash once; needs 40+ head |
| Bind `set_milking` | Automation card > Rule | Herd | Ties the robot to the dairy herd's milking day |
| Service | Automation card | Confirm | Restores condition for 900,000¢ |
| Sell asset | Automation card > More | Confirm | Resale to cash, removed from NAV |
| Milk manually | Dairy barn > Milking | - | The fallback that always works |
| Report grid outage | Power card | - | Makes backup behavior honest during an outage |

- **Control notes:** the herd picker lists lactating dairy herds only, with days in milk and head count; the rule is fixed to this machine's milking rule and is shown in the player's words ("Milking day"); price and service cost are catalog values with units, not typed by the player.

## Screens and panels

- **Milker card:** condition bar with 10% service marker, 6 kW power chip, rule chip, bound herd, last run, labour saved (4 h/day) and still required (1.5 h/day).
- **Investment panel:** capital, annual upkeep, payback estimate in days, and a comparison against manual milking labour.
- **Nightly log:** milked / not milked, with the reason.
- **Herd milking chip:** "Milked today by robot" versus "Not milked - action needed", linking to both the robot and the manual action.
- **Power card:** 6 kW draw against grid or generator reserve.
- **Empty state:** "No milker yet. Manual milking takes X h/day; a robot costs 18,000,000¢ and saves 4 h/day."

## Feedback and consequences

- **Before commitment:** full price, upkeep, power, labour saved, herd size check, and a plain "what it does / what it does not do" list (it does not create milk).
- **After commitment:** nightly stamps, condition change, labour line, and the milk check unaffected except by the milking schedule.
- **Warnings:** no power, worn out, rule unbound, no lactating herd, herd not milked today.
- **Honesty:** if the robot runs but the herd still has no milk lot, the UI says the milk comes from the milking path, not the robot.
- **The deal before the button:** the purchase dialog shows cash before -> after, the 6 kW load against reserve, 4 h saved and 1.5 h kept, and the payback as an estimate with its assumptions.
- **Receipt in the dialog:** purchase, binding and service each end on a receipt (asset, rule, herd, next night's expected stamp) with the manual-milking fallback one click away.

## Progression and unlocks

- Appears once the player has a dairy herd and has milked manually for a few days.
- The payback panel unlocks after the player has seen a milk check.
- Multiple milkers and the AI cockpit automation history unlock with herd scale.

## Failure and recovery

- "You need at least 40 head for a robotic milker." -> "See holdings".
- "Not enough cash." -> "See finance".
- "No `set_milking` rule is bound; the robot is idle." -> "Bind rule".
- "No power - the robot did not run. Milk manually or restore power." -> "Milk manually".
- "The robot is worn out." -> "Service".
- The herd's "not milked" chip persists until resolved.

## Workers and automation

- Crew panel shows 4 h/day saved and 1.5 h/day residual labour; the milking chore is reassigned, not deleted.
- The robot and the manual milking action coexist; the UI says which was used.
- AI mode: the cockpit shows whether the model serviced in time and handled a power cut.

## Accessibility and comfort

- Keyboard path barn -> milker card -> actions; purchase dialog traps focus.
- Status uses text + icon; the payback chart has a text summary.
- Money uses tabular figures and a consistent currency format.
- Reduced motion disables the robot animation.
- At 360 px the investment panel and nightly log stack without horizontal overflow; the manual milking fallback is a 44 px target beside the robot card.
- Axe is clean for serious/critical issues on the milker card and purchase dialog; the power chip's name includes the kW and the source ("6 kW - grid" / "6 kW - generator").

## Player mental model and learnability

- **Prerequisites:** the student knows milking takes labour hours a day and dairy machines need power and service.
- **Likely misconception:** the robot produces milk. It only marks the herd milked for the day; the milk still comes from the milking path, so the payback panel must list what it does and does not do.
- **First success:** bind `set_milking`, see "Milked today by robot" on the herd chip and find the milk check unchanged in quality.
- **Teaching order:** the labour math (4 h saved, 1.5 h kept), rule binding, the night stamp, power and service, then manual fallback.
- **Safe practice:** the milker appears only after the player has milked manually for a few days, so the fallback is already familiar.

## Usability risks

- **Expecting the robot to mint milk** - prevention: the honesty line states the milk comes from the milking path; recovery: the nightly log and milk check are shown together.
- **Being stranded by an unbound rule or outage** - prevention: the herd chip reads "Not milked - action needed" and the error names the fix; recovery: "Milk manually" always works.
- **Skipping service on an 18,000,000¢ asset** - prevention: the 10% marker with a service alert; recovery: one-click 900,000¢ service.
- **Trusting the payback estimate as certain** - prevention: the payback is labelled an estimate tied to current labour cost; recovery: the investment panel shows the assumptions.
- **A payback shown as one certain number** - prevention: it reads "about N days at today's labour cost" with the assumptions visible; recovery: the panel lets the player see the estimate at a different labour cost.
- **A "milked" stamp while the tank is empty** - prevention: the herd chip and tank widget are shown together, and the honesty line repeats that milk comes from the milking path; recovery: the milk check shows the actual litres.

## Emotional experience and pacing

- **Before:** awe at the price tag and hope for a calmer morning.
- **During:** reassurance each night the log stamps a milking, tension when power fails.
- **After:** quiet pride in a big investment that holds - or a lesson about upkeep.
- **Peak and ending:** the first robot-milked morning is the peak; the quarterly payback review is the ending. Remove smugness - the robot must complement, never replace, the dairy path.

## Juice and feedback moments

- **Robot milking stamp** (level 2): the herd chip flips to "Milked today by robot" and the log line posts; reduced motion: instant chip; sound: none.
- **Purchase** (level 1): the capital line posts to the ledger with a payback meter; reduced motion: static meter; sound: none.
- **Power failure** (level 1): the card shows "did not run: no power" with the manual button; reduced motion: same; sound: none.

## Open questions

- Is an 18,000,000¢ purchase meaningful in a short run, or does it only make sense in a long-save mode?
- Do students understand "marks the milking day" before or only after the first milk check?
- Should the robot ever be allowed to fail silently once, as a lesson?

## Acceptance criteria

- [ ] A student can buy, bind and service the milker without reading JSON or a tool name.
- [ ] The purchase shows a payback preview and requires confirmation.
- [ ] Nightly outcomes appear in the log and inbox.
- [ ] The UI never claims the robot creates milk; it marks the milking day.
- [ ] A power cut or worn condition stops it and offers manual milking.
- [ ] The 40-head minimum and the asset cap are enforced clearly.
- [ ] Labour saved and residual labour appear in the crew panel.
- [ ] Resale updates cash and NAV once.
- [ ] The herd shows a clear "not milked" state when both paths fail.
- [ ] The purchase dialog shows full price, upkeep, the 6 kW load, labour saved and kept, and a payback labelled estimate with its assumptions.
- [ ] Every money and power figure is unit-labelled and formatted; no raw rule name or asset id appears on a player surface.
- [ ] Buying, binding and servicing end on an in-dialog receipt; nightly outcomes post to the log and inbox.
- [ ] The herd chip distinguishes "milked by robot", "milked manually" and "not milked", each with the next action.
- [ ] A test would fail if the UI claimed the robot creates milk or if a power cut stopped offering manual milking.

## Core dependencies (out of scope)

- The exact `set_milking` effect, condition decay and power gating are engine rules.
- Milk production, tank temperature and mastitis come from the dairy system.
- Generator and grid behavior come from the power system.
- Labour-hour valuation is the worker system's truth.
