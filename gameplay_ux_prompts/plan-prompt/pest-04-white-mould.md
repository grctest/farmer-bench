# White mould - gameplay UX prompt

> Adapted from `prompts/plan-prompt/pest-04-white-mould.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

A cool, foggy stretch settles over your soybeans while the canopy closes. Weeks later you pull a stem and find the white fuzzy mould and hard black sclerotia. You are the grower who has to respect how hard this disease is to stop: a $28/acre spray that only works 55% of the time, and a harvest that reveals what you missed.

## Goals

- Make cool, wet canopy conditions the visible driver of white mould risk.
- Set honest expectations for a **55% efficacy** treatment: it helps, it does not guarantee.
- Show that the disease can be settled at harvest/crop completion, so scouting alone does not tell the whole story.
- Let the player see the 22% maximum loss on grade and yield.
- Make resistance from repeated same-mode sprays visible.
- Keep the 380 degree-day band advisory, not a promise.

## Where it appears

- **Guided Farm:** soybean field health card "White mould" chip; canopy-closure and humidity banner; Inbox "Cool wet spell - white mould risk"; Plan-queue "Scout soybeans" / "Fungicide pass"; harvest card "White mould found at harvest"; suggestion "This canopy is dense - consider a pass"; journal.
- **Manual:** More Tools -> Crop protection; scout form; spray work order; harvest inspection; pest encyclopedia; field history.
- **AI cockpit:** wetness/canopy chart, pressure curve, threshold, treatment trace, harvest-time disease attribution, resistance state.

## Core loop

1. **Notice** a cool wet spell or a scouting note.
2. **Inspect** canopy, wetness hours, stage, pressure and threshold.
3. **Choose** a $28/acre fungicide, a different mode, or wait.
4. **Confirm** with cost, window, PHI, efficacy and resistance warnings.
5. **See** pressure change now, and a harvest inspection later.
6. **Harvest** and read the white-mould grade/yield hit.
7. **Review** whether the pass paid at only 55% efficacy.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card -> Scout | Field | Pressure, canopy, stage, lesion/stem signs |
| Read profile | Disease chip -> Details | - | Host, wetness threshold, $28/acre, 55% efficacy, 22% max loss |
| Spray | Drawer -> Treat | Field, mode, acres | Work order; $28/acre charged |
| Inspect at harvest | Harvest card -> Inspect | Lot | Reveals harvest-time disease level |
| Set alert | Drawer -> Bell | Wetness or stage | Inbox alert |
| Sell | Market -> Sell | Lot, quantity | Settled grade priced at every outlet |

## Screens and panels

- **Canopy risk card:** canopy density, wetness hours, temperature band, and a plain risk sentence.
- **Pressure gauge** with threshold and an advisory forecast ghost.
- **Efficacy honesty panel:** "A spray controls about 55 out of 100 pressure points - expect some loss even after treatment."
- **Treatment compare:** Spray ($28/acre, 55%, resistance +), Rotate mode, Wait (up to 22% loss).
- **Harvest inspection card:** stem symptoms, grade deduction and a plain "found / not found" result.
- **Resistance meter** and mode history.

## Feedback and consequences

- **Before:** $28 x acres, window, PHI, resistance delta and a realistic loss-avoided range.
- **After:** pressure delta, ledger line and journal.
- **At harvest:** "White mould reduced this lot's grade - X bu equivalent" with the settled number.
- **No overclaim:** the UI never says "treated, so safe"; it says "treated - residual risk remains".
- **Advisory band** never rendered as dollars.
- **Sale:** loss follows the lot to every buyer.

## Progression and unlocks

- Basic scouting/spray from first soybean season.
- Harvest inspection detail after the first moldy lot.
- Resistance management after a repeated spray.
- Mastery: profitable white mould year, low resistance, and a documented comparison of treated versus untreated strips if the player sim supports it.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Out of stage | "The crop is past the vulnerable stage." | Plan earlier next season |
| No cash | "The spray needs $1,120; you have $400." | Sell, borrow, treat fewer acres |
| PHI blocked | "Too close to harvest." | Harvest and inspect |
| Weather-washed | "Rain reduced the protectant." | Re-apply inside the window or accept |
| Harvest outbreak | "White mould found at harvest." | Sell at settled grade; learn for next year |
| Duplicate | "Already treated - no double charge." | Field history |
| Caller-forged efficacy | No efficacy field | Read-only profile |

## Workers and automation

- Scouting crew; agronomist explains canopy risk and the 55% efficacy.
- Automation: wetness alerts, "queue spray for approval", harvest-inspection reminder.
- No auto-spray; player confirms cost and window.

## Accessibility and comfort

- Keyboard path through canopy card, gauge and confirm.
- Wetness and pressure have text values; status is icon + word.
- Units: hours, $, acres, bu, days.
- Reduced motion; screen-reader summaries for charts.
- The harvest inspection result is announced as text, not color alone.

## Acceptance criteria

- [ ] A student understands that a $28/acre spray is only 55% effective.
- [ ] Cool wet canopy conditions visibly raise risk.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease is visible and reaches grade and sale.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit attributes loss to white mould at harvest.

## Core dependencies (out of scope)

- Pressure math, the separate harvest-time sclerotinia path, wetness thresholds.
- Degree-day band (advisory-only today), threshold formula, resistance constants.
- How grade loss and mycotoxin-style quality settle at each outlet.
