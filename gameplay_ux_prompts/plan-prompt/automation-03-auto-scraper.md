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

## Acceptance criteria

- [ ] A student can buy, bind and service the scraper without reading JSON or a tool name.
- [ ] Purchase and service show a preview and confirmation.
- [ ] Nightly results and condition events appear in the log.
- [ ] The manure-stream reduction is visible and attributed to the scraper.
- [ ] Power loss or a worn condition stops it with a next action.
- [ ] The 60-head minimum and cap are enforced clearly.
- [ ] Labour saved and remaining appear in the crew panel.
- [ ] Resale updates cash and NAV once.

## Core dependencies (out of scope)

- The 0.6 manure multiplier, condition decay and power gating are engine rules.
- Herd manure production and nutrient content come from the livestock and nutrient systems.
- Power comes from the power system.
