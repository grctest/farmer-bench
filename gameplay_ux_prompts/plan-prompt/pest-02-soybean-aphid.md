# Soybean aphid - gameplay UX prompt

> Adapted from `prompts/plan-prompt/pest-02-soybean-aphid.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You part a soybean canopy and find it crawling with aphids - and a few lady beetles working the same rows. You get to be the scout who knows that a spray can cost more than it saves and can knock out the very insects helping you. The fantasy is balancing a cheap $22/acre rescue against a resistant, worse outbreak next year.

## Goals

- Make aphid pressure legible early, when it is still cheap to act.
- Teach the economic threshold and the real crop value behind it, so "spray because bugs" becomes "spray because it pays".
- Make beneficial insects a visible, usable ally: lady beetles, lacewings, parasitic wasps and predatory mites suppress the same aphid pressure.
- Show resistance growth from repeated same-mode sprays.
- Make an untreated outbreak reduce real soybean yield or grade, and make the loss follow the lot to the buyer.
- Keep the degree-day band honest: a forecast, not a settled loss.

## Where it appears

- **Guided Farm:** soybean field health card with an "Aphid" chip; aphid alert in the Inbox; beneficials tray on the field; Plan-queue "Scout soybeans" / "Spray for aphids"; suggestion "Beneficials are holding - wait?"; season journal.
- **Manual:** More Tools -> Crop protection; scout form; spray work order; beneficial release; pest encyclopedia; field history.
- **AI cockpit:** pressure chart with threshold, beneficial suppression overlay, spray decision trace, resistance timeline, harvest-loss attribution.

## Core loop

1. **Notice** an aphid alert, a scout report or a beneficial activity note.
2. **Inspect** pressure, threshold, stage, beneficial population and weather.
3. **Choose** beneficial release, a spray, a tank-mix or watchful waiting.
4. **Confirm** with cost, window, PHI, resistance and beneficial-harm warnings visible.
5. **See** the pressure response and the journal entry.
6. **Harvest and sell** to see whether the decision paid.
7. **Review** resistance and beneficial health for next season.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card -> Scout | Field | Fresh aphid pressure, stage, beneficial counts |
| Read profile | Aphid chip -> Details | - | Host, stage window, threshold, $22/acre, 80% efficacy, 20% max loss |
| Release beneficials | Beneficials tray -> Release | Field, species | Suppression applied; no resistance cost |
| Spray | Aphid drawer -> Treat | Field, mode, acres | $22/acre charged; pressure reduced; resistance rises |
| Tank-mix | Spray form -> Add partner | Two modes | +0.05 resistance warning |
| Set alert | Aphid drawer -> Bell | Threshold or stage | Inbox alert when crossed |
| Inspect lot | Holdings -> Lot | Lot | Yield/grade and attributed loss |
| Sell | Market -> Sell | Lot, quantity | Buyer sees settled quality |

## Screens and panels

- **Field health card:** pressure bar with threshold notch, status word, beneficial icons with a small "suppression" meter.
- **Aphid drawer:** pressure gauge; stage strip; "forecast band (420 degree-days) - advisory" panel; a beneficial lineup with each species' role and cost to release; treatment compare.
- **Treatment compare:** Spray ($22/acre, 80% efficacy, resistance up), Beneficials (cost, suppression, no resistance), Wait (free, up to 20% loss risk). Each shows the projected pressure bar.
- **Beneficials tray:** lady beetle, lacewing, parasitic wasp, predatory mite - each with a short "what it eats" line, availability and release cost.
- **Resistance meter:** "Same-mode sprays: 2 - resistance rising."
- **Harvest attribution:** "Aphids cut this lot by X bu - estimated" beside the settled grade.

## Feedback and consequences

- **Before:** $22 x acres total, window, PHI, resistance delta and "this spray will also reduce your beneficials by Y%".
- **After:** pressure delta, beneficial delta, cash ledger line and journal sentence.
- **Alert copy:** "Aphids crossed the economic threshold on Field 3 - treat or release beneficials within 5 days."
- **Forecast honesty:** the degree-day curve is tagged advisory and never rendered as dollars.
- **Weather:** rain or heat can reduce a spray's effect; the failure is shown, not hidden.
- **Harvest and sale:** grade/yield delta and the resulting price at every outlet; no buyer should quietly ignore it.

## Progression and unlocks

- First soybean season: pressure bar, scout and spray.
- After first beneficial encounter: release action and the beneficial-harm warning.
- After first repeat spray: resistance meter.
- Mastery objectives: hold aphids below threshold with beneficials only; keep resistance "Fresh" all season; beat last season's net margin.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Out of stage | "Aphids are not vulnerable at this stage - scout later." | Set a stage alert |
| No cash | "The spray needs $660; you have $300." | Sell, borrow, treat fewer acres or release cheaper beneficials |
| PHI blocked | "Too close to harvest for this product." | Wait, harvest, or pick a shorter-PHI option |
| Weather-washed | "The spray lost potency in the rain." | Re-spray or accept partial control |
| Untreated outbreak | "Aphid damage is severe; yield is being lost." | Harvest, record the lesson, plan next season |
| Duplicate | "Already treated today - no double charge." | Check field history |
| Forged price/efficacy | No editable efficacy, cost or price | Read-only profile values |

## Workers and automation

- Scouting crew duty "Scout soybean fields weekly"; results in Inbox and cards.
- Beneficial release can be a queued duty with a preview of species and cost.
- Automation: threshold alerts, "queue spray for approval", "never spray when beneficial suppression is above X%" guard.
- The agronomist contact explains the trade-off; no auto-spend without confirmation.

## Accessibility and comfort

- Full keyboard path; focus moves into the drawer and returns to the field card.
- Color-blind-safe status: icon + word + bar pattern.
- Numbers in $, acres, bu, days; beneficial counts as integers.
- The beneficial icons have text labels and screen-reader descriptions.
- Reduced motion turns the pressure animation into a static delta.

## Acceptance criteria

- [ ] A student can diagnose an aphid outbreak and choose spray versus beneficials without JSON.
- [ ] The threshold decision shows cost ($22/acre), efficacy (80%), max loss (20%) and expected trade-off.
- [ ] Beneficials visibly suppress pressure and are harmed by sprays.
- [ ] The degree-day band is labelled advisory, never as cash.
- [ ] Resistance rises after same-mode sprays and is visible before the next spray.
- [ ] Loss reaches lot grade/yield and every sale outlet.
- [ ] Each rejection is specific and recoverable.
- [ ] The AI cockpit explains the beneficial-versus-spray choice.

## Core dependencies (out of scope)

- Aphid pressure math, degree-day band (advisory-only today) and threshold formula.
- Beneficial suppression values and the shared suppression floor.
- Resistance constants and the harvest/settlement path.
