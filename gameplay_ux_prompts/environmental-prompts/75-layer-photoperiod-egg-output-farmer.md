# Layer photoperiod egg output farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/75-layer-photoperiod-egg-output-farmer.md`. Focus: the Guided Farm experience of running a layer flock on a light programme - hours of light, the lay multiplier, molt, and the egg lot.

## Player fantasy

You run the lights in the hen house. More light up to the stimulatory point means more eggs, a molt means fewer, and you want to feel that lever in your hand: set the hours, see the flock's expected lay change honestly, and watch the egg lot post each night with the shell quality your feed and health earned.

## Goals

- **See the light state**: light hours, the lay multiplier and the molt state on the flock card before any egg count appears.
- **Set light deliberately**: the light programme is a real action with a bounded range, a running cost and a persisted value that the flock remembers.
- **Understand the lay response**: the multiplier's effect is shown as a factor on the daily egg count, with the stimulatory point marked and no claim of more than the engine gives.
- **Trust the nightly write**: the egg lot posts once per night, with count, grade and shell quality, and never double-posts.
- **Learn the curve**: a season view that compares maintained light, short days and a molt so the student sees the production curve, not a single number.

## Where it appears

- **Guided Farm:** the Animals desk flock card, the Light programme panel, the Egg production panel, the Nightly egg lot entry in the journal, and the season recap.
- **Manual:** the poultry light and flock forms with flock pickers - brief.
- **AI cockpit:** the flock view with light hours, multiplier, molt state and the nightly egg lot, calls made and rejected with reason - brief.

## Core loop

1. **Notice** the flock card's light hours, lay multiplier and molt state.
2. **Choose** a light setting, or a molt or recovery action.
3. **Confirm** after a preview of the expected lay change, cost and any welfare limit.
4. **See** the egg lot post that night with count and quality.
5. **Plan** the next stretch from the production curve and the recap.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the flock | Flock card | - | Age, health, light hours, lay multiplier, molt state |
| Set the light programme | Light panel > Set hours | Flock, hours | Persisted hours with cost and expected lay effect |
| Start a molt | Light panel > Molt | Flock, method | Molt state begins; lay suppressed; welfare limits checked |
| End a molt | Light panel > Recover | Flock | Recovery begins; lay returns over time |
| Check the egg lot | Egg panel | - | Last night's lot: count, grade and shell quality |
| Review the season | Season recap > Layers | - | Production curve across light regimes |

- **Control specificity:** the Light panel is a flock picker (name, birds, age band, molt state) plus the hours slider with a numeric input beside it, and the Molt action is a method select; the slider and the number stay in sync and both are keyboard-operable.
- **Bounds, units, defaults:** hours are bounded to the programme's minimum and maximum with the stimulatory point marked on the track, default to the flock's persisted setting (never to the maximum), and read as whole hours with the cost per day updating live.
- **Picker over id:** flocks are chosen by name, bird count and molt state; no flock id is typed, and a molt method is chosen by its plain name rather than a code.

## Screens and panels

- **Flock card:** birds, age band, health status, light hours, lay multiplier as a factor, and molt badge - all before the egg count.
- **Light panel:** a slider from the minimum to maximum hours with the stimulatory point marked, the current setting, the cost per day, and the expected effect on lay as a labeled range.
- **Egg production panel:** yesterday's eggs as settled, tomorrow's as an estimate, the grade split and the shell quality note with its drivers (feed, health).
- **Molt card:** molt method, duration, welfare checklist, and the lay suppression explained.
- **Nightly lot entry:** one journal line per night with the count and grade, linking to the flock.
- **Empty state:** "No eggs yet. The first lot posts after the flock reaches laying age."

## Feedback and consequences

- **Before commitment**: the current multiplier, the expected new multiplier as an estimate, the daily cost, and the welfare limit that cannot be crossed.
- **After commitment**: the light value persists on the flock, the journal records the change, and the next nightly lot shows the settled result.
- **Warnings**: hours near the maximum, a molt without the welfare preconditions, feed quality low enough to hurt shells, and a lay multiplier that has not changed despite a light change (a real "it may take days" note, not a fake result).
- **Never hide**: that the lay effect is a multiplier with a curve, not a straight line; that lighting costs money daily; or that the shell quality is driven by feed and health.
- **In-dialog receipt:** the light change closes on a receipt in the dialog - flock, hours before -> after, multiplier before -> after as an estimate, daily cost - with "Set another flock" before Done.
- **The deal is visible before commitment:** the panel shows the current multiplier, the expected new multiplier as a labelled range, the daily cost and the welfare limit together above Confirm, so pushing the slider past the stimulatory point is seen to stop helping.

## Progression and unlocks

- **New player:** one flock at laying age, the light slider and the first egg lot.
- **Mid game:** the stimulatory point, molt and recovery, and feed quality's effect on shells.
- **Later:** multiple flocks with different light regimes and the recap comparing them.

## Failure and recovery

- "Light hours must be between the minimum and maximum." -> the slider shows the allowed range and the reason for the limit.
- "A molt is not allowed while the flock is in this health state." -> the welfare checklist shows what is missing and links to the health action.
- "The egg lot did not post last night: the flock is in molt." -> the card explains suppression and shows the expected return date as an estimate.
- Every refusal stays in the journal with its reason and the next valid action.

## Workers and automation

- Daily chores - feed, water, collect, light check, health watch - are work orders with a crew and a phase; the crew panel shows what is skipped when nobody is free.
- Egg collection can be assigned; a missed collection is shown on the flock card rather than quietly reducing the lot.

## Accessibility and comfort

- Keyboard path: flock card -> light panel -> slider -> confirm; focus returns to the card.
- Light hours, multiplier and molt state use text and icons, not only brightness or color cues.
- Hours, eggs, currency and grade with tabular figures; estimates are marked.
- Reduced motion: the production curve snaps to its latest point; dust and feather particles are decorative and can be off.
- Plain words: "photoperiod", "stimulatory point", "molt" and "lay multiplier" are explained once.
- Keyboard: Flock card -> Light panel -> slider (arrow keys, Home/End to the bounds) or the numeric input -> Review -> Confirm, with Escape closing the panel and focus returning to the flock card; the stimulatory marker is announced as "stimulatory point, 14 hours".
- 360 px: the flock card and light panel stack in one column; the slider track, its markers and the egg panel's grade split fit without horizontal overflow, and the slider thumb and Confirm are 44 px targets.
- The molt badge, light state and multiplier are text plus icon, not brightness alone, and the slider's accessible name includes its value and unit; axe is clean with the light panel open.

## Player mental model and learnability

- **Prerequisites:** hens need light to lay, they stop laying when they molt, and feed affects the eggs.
- **Likely misconception:** that more light is always better - students will push the slider to the maximum. The stimulatory point marked on the slider and the flat curve beyond it exist to correct this.
- **First success:** setting light to the stimulatory point and watching the multiplier and the nightly lot rise honestly.
- **Teaching order:** light state -> multiplier -> egg lot -> stimulatory point -> molt, by doing across a few nights.
- **Safe practice:** Practice mode with a small flock; light changes are reversible and a molt is previewed with its welfare checks.

## Usability risks

- **The lay multiplier is displayed but not applied** - prevention: the egg panel shows the multiplier as a factor on the count, and the nightly lot reconciles to it; recovery: a discrepancy line names the gap instead of hiding it.
- **The egg lot double-posts** - prevention: one lot per night with a receipt and an id; recovery: the journal shows duplicates if they ever occur.
- **Yesterday's count is read as tomorrow's forecast** - prevention: settled versus estimated are separated and labeled; recovery: the history table shows actuals against estimates.
- **More light is assumed to keep helping** - prevention: the curve with the stimulatory point; recovery: the recap shows production across settings.
- **Setting hours past the maximum is disabled with no reason** - prevention: the slider stops at the bound and the limit's reason ("welfare maximum - the flock cannot rest below 8 dark hours") is written under it; recovery: the refusal is journaled with the health action that could change it.
- **The expected multiplier is read as tomorrow's count** - prevention: the egg panel separates the settled yesterday lot from the estimated new multiplier and marks the response lag as "may take days"; recovery: the nightly lot reconciles the actual count against the estimate.
- **An unpublished value is read as zero eggs** - prevention: when the lay multiplier or shell drivers are not published, the panel shows "not available" rather than 0; recovery: the egg history keeps the last settled lot and the gap is visible.

## Emotional experience and pacing

- **Before:** curiosity - a dial to turn and a flock to watch.
- **During:** a calm nightly rhythm with a small suspense as the lot posts.
- **After:** satisfaction when the curve bends the way the theory said, and patience during a molt.
- **Peak and ending:** the peak is the first night at the stimulatory point with a full lot; the ending is the season curve. Remove opacity: the multiplier should never be a mystery factor.

## Juice and feedback moments

- **Light slider moves** (level 1): the multiplier preview updates with the stimulatory point marker visible; reduced motion: numbers update in place; sound: none.
- **Egg lot posts** (level 2): the tray fills and the count settles with the grade split; reduced motion: final count with a 150 ms highlight; sound: soft clucks, opt-in.
- **Molt begins** (level 2): the molt badge appears and the curve dips, honestly; reduced motion: static badge; sound: none.
- **Season curve completes** (level 3): the production curve draws its final segment and the regimes are compared, once; reduced motion: static curve; sound: a short, warm tone, opt-in.

## Open questions

- Should the stimulatory point be visible from day one or discovered by experiment?
- How long should the lay response lag behind a light change before it is shown as "settling"?
- Is a molt better as a player choice or a scheduled event?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The flock card shows light hours, lay multiplier and molt state before the egg count.
- [ ] The light programme persists on the flock and shows its daily cost.
- [ ] The nightly egg lot posts once and reconciles to the multiplier and molt state.
- [ ] Shell quality names its drivers (feed, health).
- [ ] The stimulatory point is marked so more light is not assumed to always help.
- [ ] No raw tool name, JSON or flock id appears on the light panel; the flock is a picker showing birds, age and molt state.
- [ ] Hours are bounded to the programme range, unit-labelled and defaulted to the persisted setting; the slider and numeric input agree.
- [ ] The panel shows current and expected multiplier (as a range), daily cost and the welfare limit before Confirm, and the receipt repeats the settled values afterwards.
- [ ] Yesterday's settled count and tomorrow's estimate are visually distinct; an unpublished value shows "not available", not zero.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the light panel open.
- [ ] A test names the behaviour: the light value persists on the flock, the nightly lot reconciles to the multiplier and molt state, and a second Night pass does not double-post the lot.

## Core dependencies (out of scope)

- The lay multiplier, stimulatory hours, molt suppression and egg settlement are engine behavior; the UI displays them.
- The nightly poultry pass owns the egg lot, grade and shell quality; the UI reports them.
- Egg revenue and NAV settlement are engine authority; the UI shows the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
