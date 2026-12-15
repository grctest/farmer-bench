# Auto scraper - gameplay UX prompt

> Adapted from `prompts/plan-prompt/automation-03-auto-scraper.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Put a tireless cleaner in the barn aisle so the pen stays workable and the manure pile stops growing faster than you can handle it - a modest machine with a very visible daily effect.

## Goals

- Make the scraper's effect concrete: it scrapes the pen and roughly 40% less manure accumulates in the herd's manure stream.
- Teach the upkeep loop: 2 kW, night-by-night condition wear, 240,000¢ service, and a worn scraper that quietly stops.
- Make the rule binding visible: `overnight_work_continuation` must be bound, or nothing runs.
- Show the trade: 1 h/day saved, 0.25 h/day still required, and the manure-handling relief.
- Keep it honest: a no-op night is reported as such.

## Where it appears

- **Guided Farm:** a Machinery card in Holdings, an Automation panel entry, a pen "Cleanliness" line, and a manure-stream delta in the Holdings card.
- **Manual:** operations tools for buying, binding, servicing, selling and status; the manure and pen tools remain separate.
- **AI cockpit:** the model's scraper decision, its rule binding, and the nightly manure delta.

## Core loop

1. **Notice** the scraper card: condition, power, rule, last run, and the pen's manure build-up.
2. **Choose** - buy, bind `overnight_work_continuation`, service, sell, or clean manually.
3. **Confirm** the purchase with cost, power and the expected manure reduction.
4. **See** the nightly log: "Auto scraper ran - manure build-up reduced" or "did not run: no power / no rule".
5. **Maintain** before condition hits zero.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy auto scraper | Machinery > Automation | Confirm | Posts capital and cash once; needs 60+ head |
| Bind rule | Automation card > Rule | `overnight_work_continuation` | Enables nightly scraping |
| Service | Automation card | Confirm | Restores condition for the service fee |
| Sell asset | Automation card > More | Confirm | Resale to cash, removed from NAV |
| Clean pen manually | Pen screen | - | The fallback chore |

- Buy, Bind rule and Service are the three dialogs: Buy confirms capital, the 2 kW draw against supply, the 60-head check and the expected manure reduction; Service states the 240,000¢ fee and the condition it restores; Bind rule is a picker of the bound pen's night rule (shown as "Night work" with the pen named), never a free-text rule id.

## Screens and panels

- **Scraper card:** condition bar with 10% marker, 2 kW chip, rule chip, last run, manure avoided this week.
- **Pen cleanliness line:** manure stock trend with the scraper on versus off, clearly labelled as the scraper's effect.
- **Nightly log:** ran / did not run, with the reason and the manure delta.
- **Power card:** 2 kW draw against supply.
- **Empty state:** "No scraper yet. Pens fill with manure each day; a scraper costs X¢ and cuts that build-up."

## Feedback and consequences

- **Before commitment:** capital, upkeep, power, head-count check, and expected manure reduction.
- **After commitment:** manure trend, nightly lines, condition updates.
- **Warnings:** scale not met, no rule, no power, worn out, cap reached.
- **Honesty:** a night where nothing changed is reported as "no change", not "applied".
- **In-dialog receipt:** Buy and Service end on the card with a receipt - cash settled once, the power load added or the condition restored to 100%, and the first night the scraper will run - and Sell shows the resale line plus the rule it unbound.
- **Deal visible before commitment:** the buy preview reads "capital X¢ + 2 kW of Y kW supply - cuts manure build-up ~40% in this pen" and the service preview reads "240,000¢ - condition 12% -> 100%", so the trade is on screen before the button.

## Progression and unlocks

- Appears when the player has a 60+ head herd and has dealt with manure.
- A tutorial beat after the first manure overflow: "automate the scraping".
- Multiple scrapers and the AI cockpit automation history unlock with barn count.

## Failure and recovery

- "You need at least 60 head for an auto scraper." -> "See holdings".
- "No rule is bound; the scraper is idle." -> "Bind rule".
- "No power - the scraper did not run." -> "Check power".
- "The scraper is worn out." -> "Service".
- Every message stays until resolved.

## Workers and automation

- Crew panel shows 1 h/day saved and 0.25 h/day still required.
- The manual pen-cleaning chore remains available.
- AI mode: the cockpit shows if the model kept the scraper serviced and powered.

## Accessibility and comfort

- Keyboard path to the card and dialogs; focus trapped in purchase/service.
- Condition and power are text + bar + icon.
- Manure quantities use tabular figures with units.
- Reduced motion disables the scraper animation.
- Escape closes the purchase and service dialogs with a discard guard, and focus returns to the scraper card.
- At 360 px the condition bar, power chip and last-run line stack under the card title with no horizontal overflow; Buy, Service and the rule picker keep 44 px targets, and axe reports no serious or critical violations with the purchase dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows manure accumulates in pens, cleaning is a chore and machines need power.
- **Likely misconception:** the scraper removes all manure. It cuts accumulation by roughly 40% (a 0.6 multiplier), so the pen line must show a reduced trend, not an empty pen.
- **First success:** buy the scraper, bind `overnight_work_continuation` and see the manure trend flatten in the nightly log.
- **Teaching order:** manure overflow, the machine purchase, rule binding, the nightly delta, then condition and service.
- **Safe practice:** it appears only after the herd passes 60 head and the player has handled manure once, with manual cleaning still available.

## Usability risks

- **Expecting a clean pen** - prevention: the pen line labels the scraper's effect as a reduction with the on/off comparison; recovery: the weekly manure delta explains the remainder.
- **Forgetting the rule** - prevention: the card shows the rule chip as unbound and the log says nothing ran; recovery: "Bind rule" one click away.
- **Ignoring condition wear** - prevention: the 10% marker plus service alert; recovery: service restores it.
- **Misreading a quiet night** - prevention: the log says "no change" rather than "applied"; recovery: the log links to power and rule state.
- **A disabled Buy with no visible reason** - prevention: under 60 head or at the cap the button carries its reason ("Needs 60 head - you have 42") and the check is repeated in the preview; recovery: the reason links to the pen or the asset list.
- **A missing manure delta read as zero** - prevention: a night that did not run shows "no change" with the cause and never plots as an avoided-manure bar; recovery: the log entry links to power and rule state.

## Emotional experience and pacing

- **Before:** mild drudgery - the manure pile is winning.
- **During:** steady relief as the nightly line posts a delta.
- **After:** the pen feels managed, and the pile is shrinking.
- **Peak and ending:** the first week's manure reduction summary is the peak; the service reminder closes the loop. Remove resentment - a chore should become a solved problem.

## Juice and feedback moments

- **Nightly scrape** (level 1): the manure stock bar steps down and the delta posts; reduced motion: numeric update; sound: none.
- **Purchase** (level 1): the capital line posts with the 2 kW load chip; reduced motion: same; sound: none.
- **Weekly manure summary** (level 2): the avoided-manure figure tallies on the Holdings card; reduced motion: final number; sound: none.

## Open questions

- Is a 40% reduction legible enough that students attribute it to the machine?
- Do students ever regret buying it because manual cleaning still appears?
- Should the scraper pen line show a running total of avoided manure or only the weekly delta?

## Acceptance criteria

- [ ] A student can buy, bind and service the scraper without reading JSON or a tool name.
- [ ] Purchase and service show a preview and confirmation.
- [ ] Nightly results and condition events appear in the log.
- [ ] The manure-stream reduction is visible and attributed to the scraper.
- [ ] Power loss or a worn condition stops it with a next action.
- [ ] The 60-head minimum and cap are enforced clearly.
- [ ] Labour saved and remaining appear in the crew panel.
- [ ] Resale updates cash and NAV once.
- [ ] The scraper card states condition as a percentage with a text state, the 2 kW load against supply, the bound rule and the last run in player words.
- [ ] Buy and Service preview the cash line, the power change and the effect before confirmation, and the receipt settles each once.
- [ ] A night that did not scrape reads "no change - no power / no rule / worn out", never an avoided-manure figure.
- [ ] The 40% reduction is labelled an estimate until the weekly settled delta, and a missing delta is not shown as zero.
- [ ] At 360 px the card and dialogs do not overflow horizontally, and axe is clean with the purchase dialog open.

## Core dependencies (out of scope)

- The 0.6 manure multiplier, condition decay and power gating are engine rules.
- Herd manure production and nutrient content come from the livestock and nutrient systems.
- Power comes from the power system.
