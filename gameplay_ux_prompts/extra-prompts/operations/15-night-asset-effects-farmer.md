# Night-asset-effects farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/15-night-asset-effects-farmer.md`. Focus: each automation asset does its night job once and wears once - and only when it has power and service.

## Player fantasy

Your machines are helpers with needs. The irrigation controller wants power, the barn fan wants service, and both show honest wear after a night's work. When you cut power, the helper stops instead of pretending - and the wear ledger stays clean, one charge per night, never two.

## Goals

- **See the asset:** profile, effect, power status, service state and condition are visible before night.
- **Power gates:** an unpowered asset applies no night effect.
- **Service gates:** a lapsed asset is ineligible until serviced.
- **One effect:** each night applies the asset's effect exactly once.
- **One wear:** use charges wear once per night, not per call or per log line.
- **Honest negatives:** cutting power or letting service lapse shows "did not run", not a silent skip.
- **Learning:** the student learns that automation has upkeep, not just a purchase price.

## Where it appears

- **Guided Farm:** the Asset rack - cards for each automation asset with a power badge, a service badge, a condition bar and its night profile - and the Night brief entries that report what each asset did.
- **Manual:** the automation asset form for servicing and power toggling - brief.
- **AI cockpit:** the night pass log with each asset's eligibility, effect and wear charge - brief.

## Core loop

1. **Notice** the rack: power, service and condition before night.
2. **Choose** to service an asset, restore power, or leave it idle.
3. **Confirm** a service with its cost and the night it will be ready for.
4. **See** the Night brief: "Irrigation controller - watered 12 beds - wear 2%".
5. **Plan** maintenance so no asset skips two nights in a row.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open an asset | Asset rack | Card | Profile, effect, power, service and condition |
| Service an asset | Card > Service | Confirmation | Service restored; eligible again |
| Toggle power | Card > Power | - | Power on or off; the effect follows |
| Inspect the night log | Night brief | Asset | Effect applied and wear charged, once |
| Buy or upgrade | Asset shop | Asset type | A new asset joins the rack |
| View the profile | Card > Profile | - | What it does, what it needs and its wear rate |

- Service and power are the two real controls: Service previews its cost and the first eligible night, Power is a labelled toggle with the effect consequence ("stops tonight"), and neither is disabled without a reason.

## Screens and panels

- **Asset card:** name, icon, effect summary, power badge, service badge, condition bar with a percentage and a "last night" line.
- **Power badge:** "Powered" or "No power" with the reason.
- **Service badge:** "Serviced" or "Service due in 2 nights".
- **Night brief entry:** "Irrigation controller - powered, serviced - watered 12 beds - wear 2% - condition 74%".
- **Skipped entry:** "Barn fan - no power - no effect, no wear".
- **Condition detail:** wear history per night, one line each.
- **Empty state:** "No automation assets yet. Buy one to automate night work."

## Feedback and consequences

- **Before commitment:** servicing shows cost and when the asset becomes eligible; cutting power warns "the effect stops tonight".
- **After commitment:** the card and the Night brief update together; wear is one line.
- **Negative probe:** "No power - the night effect did not run." and "Service overdue - the night effect did not run."
- **Never hide:** a skipped night, a double-charge suspicion, or a condition the engine cannot compute - "not available" rather than an estimate.
- **In-dialog receipt:** servicing ends on the card with a receipt - cost settled, crew hours used, and the night it will first be eligible - and every night's work is receipted in the Night brief line rather than a separate toast.
- **Deal visible before commitment:** before servicing or cutting power, the card shows the cost and the consequence ("eligible tonight" / "effect stops tonight, no wear"), so the trade is visible.

## Progression and unlocks

- **New player:** one asset, its power badge and the Night brief line.
- **First service:** the service badge and the maintenance cost.
- **Mid game:** condition and wear history.
- **Later:** managing a rack of assets through a season without a surprise breakdown.

## Failure and recovery

- "This asset didn't run: no power." -> the power toggle is inline.
- "Service is overdue - repair it to resume the night effect." -> the service cost is shown.
- "Wear was already charged tonight. Repeating the log won't charge it again." -> the single line is shown.
- "This asset's profile isn't available." -> "not available" instead of a guessed effect.
- Every refusal leaves condition and power unchanged and is kept in the night log.

## Workers and automation

Service is crew work: the card names the crew hours and the skill needed, and the receipt settles them once. The asset's effect may replace crew work ("the controller watered while the crew slept"), and the Night brief says which. Power is a farm utility, so the card links to the power source rather than pretending the asset is self-sufficient.

## Accessibility and comfort

- Power and service are icon plus text, never color alone.
- Condition is a bar plus a percentage; wear lines carry units ("2%") and tabular figures.
- The rack is keyboard-navigable and each card announces its eligibility.
- Reduced motion: condition updates instantly; no spinning machinery.
- Sound is opt-in: a soft hum when an asset runs and a quiet clunk when it is skipped.
- Keyboard: the rack is a list of cards, Tab moves between them, Enter opens a card, Service and Power are reachable in order, and Escape closes the card and returns focus to the same card.
- At 360 px the condition bar, badges and last-night line stack under the asset name with no horizontal overflow, and the power toggle and service button meet the 44 px target.

## Player mental model and learnability

- **Prerequisites:** the student knows machines need power and maintenance.
- **Likely misconception:** "Bought automation runs forever for free." The power, service and wear badges correct it.
- **First success:** a powered, serviced asset doing its job and showing one wear line.
- **Teaching order:** asset card -> power -> service -> night effect -> wear -> skip states.
- **Safe practice:** Practice mode; power can be toggled and service is receipted.

## Usability risks

- **An unpowered asset still runs** - prevention: the power gate is enforced and the brief says "did not run"; recovery: the power badge and toggle.
- **Wear is charged twice** - prevention: one charge per night and one log line; recovery: the condition history sums to one line per night.
- **A lapsed asset looks fine** - prevention: the service badge counts down; recovery: service is one click away.
- **Trust risk - the card's condition disagrees with the log** - prevention: both come from the engine's asset state; recovery: "Report a mismatch" keeps the night and asset id.
- **An asset is disabled with no visible reason** - prevention: no power and lapsed service are separate badges with their own words, and the action that fixes each is on the card; recovery: the badge links to the utility or the service action.
- **A missing condition reads as 100%** - prevention: an unpublished condition shows "not available", not a full bar, and the last-night line keeps its wear entry; recovery: the condition history lists the known nights.

## Emotional experience and pacing

- **Before:** stewardship - the farm's helpers need care.
- **During:** simple maintenance decisions with clear costs.
- **After:** quiet satisfaction when every asset ran and none was overcharged.
- **Peak and ending:** the peak is the first full night of automation; the ending is a healthy rack. Remove the feeling that automation is a black box or a trap.

## Juice and feedback moments

- **Asset runs** (level 2): the effect line lands in the Night brief and the condition bar drops one notch; reduced motion: static line and bar; sound: a soft mechanical hum, opt-in.
- **Service restored** (level 2): the service badge resets and the asset glows once; reduced motion: static badge; sound: a short wrench-and-chime, opt-in.
- **All assets healthy** (level 3): the rack settles with every badge green and the night summary closes; reduced motion: static rack; sound: a warm maintenance motif, opt-in.

## Open questions

- Should wear be visible per night or only as a total condition?
- Is power a farm-wide switch or per asset, and how should the player learn the difference?
- Should a skipped night ever auto-notify, or is the Night brief enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An unpowered asset applies no night effect.
- [ ] An unserviced asset is ineligible until serviced.
- [ ] Each asset applies its effect exactly once per night.
- [ ] Wear is charged exactly once per night, and the history shows one line per night.
- [ ] Power status, service state and the single wear charge are inspectable each night.
- [ ] No raw asset id, profile key or JSON appears on a player surface; the asset reads by its name, and its profile in plain words.
- [ ] Condition is a percentage with a unit and a text value, and power and service each have their own word and reason.
- [ ] Service previews its cost and first eligible night, and the Night brief line is the receipt for each night's effect and wear.
- [ ] A test names the once-per-night rule: one night produces one effect and one wear line, and a repeated log read does not charge again.

## Core dependencies (out of scope)

- The engine owns asset profiles, the power and service gates, and the once-per-night effect and wear; the UI displays them.
- Farm utilities determine power availability; the asset card reflects the utility state.
- Crew hours for service come from the labour systems; the receipt reports the settlement.
