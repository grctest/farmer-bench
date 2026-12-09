# Self-propelled sprayer - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-04-self-propelled-sprayer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the crop doctor with a 400 L tank and a 180-day expiry on your accuracy. The fantasy is a perfectly timed, perfectly legal spray pass: wind low, calibration current, certified applicator in the seat, chemical going exactly where it should - and the quiet dread of a missed window or an overdue calibration wasting money in the field.

## Goals

- Acquire and run a sprayer as the backbone of crop protection, minding the 35-day lead.
- Make certification and calibration first-class gates, not footnotes.
- Show wind, drift and bee hazard before a pass.
- Show the cost of an overdue calibration: over-application, overlap waste and a drift notice.
- Keep the machine's wear, fuel, repair and resale legible.

## Where it appears

- **Guided Farm:** a Machinery Shop card ("Self-propelled sprayer"), a Spray Plan card on fields with pest pressure, and a Certification chip on the crew panel.
- **Manual:** spray work order, calibration panel, drift check dialog, refuel, repair and auction.
- **AI cockpit:** spray decisions with wind, certification, calibration state and crop-protection outcome.

## Core loop

1. **Notice:** a pest alert and a spray window; the sprayer card shows calibration age and applicator certification.
2. **Choose:** spray now, wait for better wind, or hire a contractor; calibrate first if overdue.
3. **Confirm:** a drift and label preview - wind, buffer, PHI/REI, bee hazard - plus chemical and fuel cost.
4. **See:** the pass result, crop-protection effect, any waste from overlap or over-application, and a drift notice if uncalibrated.
5. **Next:** refuel, recalibrate, service, or move to the next field.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Order sprayer | Shop card | Option, confirm | 35-day lead starts |
| Calibrate | Calibration panel | Kind | 180-day clock resets |
| Certify applicator | Crew panel | Training | Enables spray binding |
| Plan spray | Field card or work order | Product, field, window | Pass with drift check |
| Hire contractor | Spray dialog | Field, product | Contractor pass at a quote |
| Refuel | Machine card | Litres | Tank filled |
| Repair / sell | Machine card / Holdings | Option | Downtime or proceeds |

## Screens and panels

- **Shop card:** T3 sprayer, spray + transport operations, $140,000 new / $73,500 used / $3,150 lease, "35-day delivery".
- **Spray planner:** field, target pest, product, wind gauge with safe/caution/unsafe bands, buffer distance, PHI and REI dates, bee-hazard chip, expected efficacy and cost.
- **Calibration panel:** each calibration kind with its interval, days remaining, and an "Overdue" chip explaining the consequences.
- **Certification card:** applicator and WPS handler status with a training action.
- **Machine card:** condition, hours, fuel, service countdown, calibration, bound spray orders.
- **Drift notice:** a persistent record on the field when a pass was made uncalibrated.

## Feedback and consequences

- **Before spraying:** wind, drift, label and bee-hazard preview; the "Spray" button is disabled with a reason when unsafe, and can be overridden only with an explicit warning where legal.
- **After spraying:** efficacy, chemical used, waste posted to crop protection for an overdue unit, and fuel and hours.
- **Overdue calibration:** a chip on the machine and a named consequence - "chemical is drifting and you are paying for it".
- **Breakdown in season:** the missed-window risk is stated, with repair, contractor or wait options.
- **Sale/auction:** net proceeds and NAV before listing.

## Progression and unlocks

- The sprayer Shop card appears when the first pest pressure event occurs.
- Certification and calibration tutorials follow the first spray order.
- Drift management and contractor comparison unlock after the first season.

## Failure and recovery

- No certified applicator: "No certified applicator available" with a training link; the order queues rather than disappearing.
- Wind too high: wait-for-window forecast or contractor option.
- Overdue calibration: spray is allowed but consequences are pre-shown; calibrate is one click.
- Empty tank, breakdown, lien-blocked sale: specific reasons and next tools.
- All rejections roll back without consuming chemical or cash.

## Workers and automation

- An applicator is bound from the crew panel; a contractor is a quoted fallback.
- The plan queue can stage sprays by window; the advisor can warn "calibration overdue" or "wind rising"; the copilot can propose a pass for approval.

## Accessibility and comfort

- Wind is shown as a number plus a labeled band, not color alone.
- Warnings are announced and icon-labelled.
- Keyboard path through planner, drift check and confirm.
- Tabular numbers, AA contrast, reduced motion for wind animation.

## Acceptance criteria

- [ ] A student can spray a field legally without reading JSON.
- [ ] Certification and calibration are visible gates with plain explanations.
- [ ] Wind, drift, PHI/REI and bee hazard are previewed before confirmation.
- [ ] An overdue calibration produces a visible waste and a drift notice.
- [ ] A blocked spray offers wait, calibrate or contractor options.
- [ ] Repair and sale show net cash and NAV.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Certification requirements, calibration intervals and over-application postings are engine rules.
- Drift tolerance and bee-hazard conditions are server-side checks.
- Delivery lead and used condition are catalog values.
- Whether switch-trip speed is the only place the catalog speed applies is a core detail.
