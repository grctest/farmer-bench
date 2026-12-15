# Paid-information-portfolio farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/110-paid-information-portfolio-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Information desk already lists sensors, coverage, subscriptions, advice reads with bands, forecast skill and strip trials, but there is no portfolio table with a band before and after, no freshness strip, no decision ledger, no trial-to-decision link and no value-of-information readout, so the player can see the parts but not what any purchase changed.

## What the prompt asks for

- Buy and bind information: sensors and feeds cost real cash, attach to a field or source, and never take a price from the player.
- Tighten only what you cover: each asset narrows the band it owns and never discloses the hidden truth.
- Test forecasts: submit a prediction, publish its horizon, and score it against what happened.
- Run a strip trial that returns a confidence interval usable in a real input decision.
- Mind freshness: expired feeds and stale advice say so and point at renewal.
- Settle the cost: information spending posts once, reconciles with NAV, and any value-of-information figure appears only if the engine can price it.
- An Information desk with a portfolio table, a band-comparison card, a freshness strip, a forecast scorecard, a trial card, a decision ledger and an empty state.
- Suggestion cards when a feed expires or a band stays wide; journal and inbox lines for purchases and scores.
- A purchase preview: cash cost, coverage, expected narrowing labelled an estimate, expiry, and the decisions it could inform, with cash after beside the price.
- An in-dialog receipt with the asset row, its id, the band before and after and the renewal date, plus "Add another" and "Link to a decision".
- Warnings for an expired feed, a duplicate active sensor on one field, an inconclusive trial and a forecast whose horizon passed unscored.
- Never hide that a band is an estimate, that the hidden truth is never shown, or that a subscription renews.
- Manual: an info-economy group with field and source pickers. AI cockpit: purchases, multipliers in force, stale-feed refusals and rejected calls with codes.
- Accessibility: bands as numbers plus a sentence, no colour-only freshness, units, text explanations beside scores, reduced motion, 8th-grade explanations of confidence interval, fidelity and value of information.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Portfolio of assets with coverage and cost | partial | partial | no | Sensors table (`info-desk.tsx:1427-1501`), coverage matrix (`:1506-1548`), subscriptions (`:1619-1687`); no single portfolio row per asset with band and cost |
| Band with before/after comparison | partial | no | no | Read bands per analyte (`info-desk.tsx:1356-1409`; `readBands` `sensor-plan.ts:444-492`); no "without asset" band |
| Freshness as word plus age | partial | no | no | Expiring banner only at 14 days (`info-desk.tsx:1622-1660`); sensor life in the table (`:1478-1495`); no green/amber/stale strip |
| Subscription terms and renewal | partial | partial | no | Shelf with cost, term, noise multiplier (`info-desk.tsx:1550-1617`); status with expiry and lag reduction (`sensor-plan.ts:305-343`) |
| Forecast submission and scoring | partial | partial | no | `submit_forecast` card (`action-catalog.ts:838-842`); skill audit by topic (`info-desk.tsx:2049-2119`; `forecastSkill` `sensor-plan.ts:547-588`) |
| Strip-trial interval and confidence | partial | partial | no | Results table (`info-desk.tsx:2120-2170`; `stripTrial` `sensor-plan.ts:504-537`); no spans-zero sentence or decision link |
| Decision ledger linking asset to outcome | no | no | no | Nothing links an information asset to a sale or input decision |
| Value of information | no | no | no | `get_value_of_information` exists (`info-value.ts:80`) but no component reads it |
| Source catalog with accuracy, bias, lag | yes | partial | no | Table at `info-desk.tsx:1689-1790`; `adviceSourceRows` (`sensor-plan.ts:260-286`) |
| Advice with confidence, basis, expiry | partial | partial | no | Advice reads (`info-desk.tsx:1820-1975`) show `estimate`, error band, age and expiry; the "based on" line is not a brief quote |
| Purchase preview and receipt | partial | partial | no | Generic action dialog and `ChoreWizard`; no in-dialog portfolio receipt |
| Duplicate sensor refusal at the field | no | partial | no | `buy_sensor` returns a code (`info-economy.ts:274`), but the sensor purchase is only a generic form |
| Empty state | partial | no | no | "No sensors installed. Buy one from the Shop..." (`info-desk.tsx:1433-1438`); no portfolio explanation |
| Suggested next asset | no | no | no | `buildSuggestions` (`suggestions.ts:100`) has no information branch |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic records, forms or a fragment; no = nothing in the dashboard.

## Gaps

- The desk is a set of tables rather than a portfolio: no row joins an asset to its cost, its band, its freshness and the decision it informed (`info-desk.tsx:1427-1501`).
- No band-comparison card. `readBands` renders one published band per analyte (`sensor-plan.ts:444-492`), so the player never sees "wide without the sensor, narrower with it".
- No freshness strip with words and age; the only proactive notice is a 14-day expiry banner (`info-desk.tsx:1622-1660`), and a stale feed's advice is marked only by an age badge.
- No decision ledger, so "did this information pay?" is unanswerable; `get_value_of_information` (`info-value.ts:80`) is dead data in the UI.
- The trial table gives an interval and confidence but no "spans zero" sentence and no "use in a decision" path (`info-desk.tsx:2120-2170`).
- Forecast rows are aggregated by topic; a single forecast's horizon, realised outcome and explanation is not shown (`sensor-plan.ts:547-588`).
- The purchase is a generic form: no coverage line, no estimated narrowing, no expiry, no "cash after" beside the price, and no receipt with the band change.
- Duplicate-sensor refusal is a raw tool code in a generic form, not surfaced on the field card.
- No suggestion card for an expired feed or a wide band, and no empty state that explains the portfolio.

## Proposed UX

- **Information desk header**: cash spent on information this season, active assets, stale count, and a one-line "what information is for" sentence. The Town board stays below as ambient context.
- **Portfolio table**: one row per asset - name and id, what it covers, band before -> after (both labelled estimates), cost, purchased day, freshness word and age, renewal date, and a `Link to a decision` verb. Sort by freshness, filter by field.
- **Band-comparison card** on selection: the same field value drawn as a wide band without the asset and a narrower band with it, each with numbers, unit and the sentence "estimate - the true value is not shown". Never a point value.
- **Freshness strip**: "Fresh · 2 days", "Ageing · 9 days", "Stale · 21 days" as words plus icons, with a Renew button beside each stale entry.
- **Forecast scorecard**: per forecast - target, horizon, your value with its range, realised outcome, error and a plain sentence ("you were 12 bu low; the range covered the outcome").
- **Trial card**: treatment versus check, the interval, "spans zero - no clear winner" when true, replicates needed, and `Use in a decision` that prelinks an input or sale action.
- **Decision ledger**: asset, the decision it informed, date, and the realised result. If the engine cannot price the payoff, the row says "value unavailable" and shows only what was spent.
- **Purchase flow**: preview (cost, coverage, estimated narrowing, expiry, decisions it could inform, cash after) -> confirm -> in-dialog receipt (asset id, band before/after, renewal) with `Add another` and `Link to a decision`.
- **Empty state**: "No information assets. A sensor on one field is the cheapest first purchase; a feed adds market context."
- **Progressive disclosure**: header, portfolio, then the selected asset's band card, then skill and trials. No more than one detail card open.

## Data and server needs

- A typed `InformationDeskView` instead of `information?: unknown` (`protocol.ts:2405`): portfolio rows, freshness, renewal, band before/after, decision links, trial decisions and value-of-information availability.
- Expose the narrowing per asset from the engine's fidelity multipliers, and the hidden truth never at all; the band is already computed server-side.
- Surface `get_value_of_information` (`info-value.ts:80`) when it prices a decision, or publish `unavailable: true` with a reason.
- Carry the duplicate-sensor refusal to the field card, keyed by field id, not only as a tool error code (`info-economy.ts:274`).
- Publish subscription renewal day and advice lag with each advice line, so "stale" is a fact rather than a badge guess (`sensor-plan.ts:305-343`).
- Return trial interval, confidence and a spans-zero flag, plus the decision target, from `run_strip_trial` / `get_trial_results` (`info-economy.ts:864`, `:1060`).
- Post the purchase cost once and reconcile it to NAV at the year boundary (`info-economy.ts:274`).

## Accessibility

- Bands are ranges with numbers and a sentence ("45-55% moisture, estimate"), never a colour field or a needle alone.
- Freshness is a word plus an icon plus an age, never green/amber/red alone.
- Units everywhere: % moisture, $/bu, days and dollars, with tabular figures.
- Forecast and trial scores carry a text explanation beside the number.
- Reduced motion removes the band easing; the new numbers appear at once.
- At 360 px the portfolio becomes one stacked row per asset with no horizontal overflow; Renew and Cancel are 44 px targets.
- Axe: the Information desk and purchase dialog are clean, freshness is text, and names match visible content ("Subscribe", not "Go").

## Player mental model and learnability

- **Prerequisites:** a measurement is not the truth, and advice can be out of date.
- **Likely misconception:** that more information always means more profit, or that a sensor reveals the exact value. The band card and the decision ledger correct both - information narrows a range and pays only if a decision uses it.
- **First success:** seeing a band narrow and making one better-timed sale with it.
- **Teaching order:** one sensor, read the band, make a decision, then a feed with lag, then a forecast, then a trial.
- **Safe practice:** practice mode with a cheap sensor and a forgiving market; subscriptions can be cancelled before renewal.

## Usability risks

- **The band is read as the true value** - prevention: every band is labelled an estimate and the truth is never displayed; recovery: the explainer shows why a range remains.
- **A subscription renews unnoticed** - prevention: the expiry date sits on the row with a renewal warning before it; recovery: cancel before the date.
- **A trial is over-read** - prevention: the interval and "spans zero" are shown in words; recovery: the trial explainer.
- **Trust risk: cost is settled but value is not** - prevention: the ledger separates spend from estimated value and shows "unavailable" when the engine cannot price it; recovery: the ledger lists what the information informed.
- **A stale feed keeps producing fresh-looking advice** - prevention: every advice line from it says "stale" and gives the age; recovery: Renew sits beside it.
- **The expected narrowing is read as a promise** - prevention: "estimated narrowing" with a range, never a point; recovery: the portfolio table shows the actual band after purchase.

## Emotional experience and pacing

- **Before:** curiosity and a budget.
- **During:** analytical focus; each purchase is a small bet on a future decision.
- **After:** justification when a decision improves; buyer's remorse when a feed expires unused.
- **Peak and ending:** the peak is the first decision that visibly improves because of information; the ending is the season review of spend against outcomes. Remove spreadsheet fatigue - every row must lead to a decision.

## Juice and feedback moments

- **Band tightens** (level 1): the range shrinks to its new width and the numbers settle; reduced motion: final numbers; sound: none.
- **Forecast scores** (level 2): the score counts in and the outcome line appears; reduced motion: final score; sound: a soft tick, opt-in.
- **Trial concludes** (level 2): the interval draws once and the decision link lights; reduced motion: static interval; sound: one low confirming note, opt-in.
- **Subscription expires** (level 1): the row turns stale with its age, no animation; reduced motion: same; sound: none.

## Open questions

- How many information assets can a student manage before the portfolio needs a filter?
- Should the game show a value-of-information number if the engine can only estimate it?
- Does a strip trial teach statistics better than a forecast score, or the other way round?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Purchases post real cash and create one bound asset with an id.
- [ ] The hidden truth is never displayed; only bands and their labels.
- [ ] An expired feed's advice is marked stale and points at renewal.
- [ ] A duplicate active sensor on the same field is refused at the field.
- [ ] Information costs reconcile with NAV at the year boundary.
- [ ] A value-of-information readout appears only if the engine publishes it, otherwise "unavailable".
- [ ] A trial cannot be replayed for a second, different conclusion.
- [ ] No tool name, JSON or feed id on the desk; the asset reads "Soil moisture sensor - Field A".
- [ ] Every number is bounded and unit-labelled: cost in dollars, moisture %, $/bu and days, with the forecast value clamped and the term defaulted.
- [ ] The deal is visible before commitment: cost, coverage, estimated narrowing, expiry and the decision it informs.
- [ ] The purchase ends in-dialog with the asset row and band change.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names that a duplicate sensor is refused at the field.

## Core dependencies (out of scope)

- Sensor, subscription and advice fidelity multipliers are engine rules; the UI shows the resulting bands and never the hidden truth.
- Purchase prices, renewal dates and lag are engine and catalog authority; the UI displays them.
- Forecast scoring and strip-trial statistics are engine models; the UI presents their published results.
- Information cost posting and NAV are engine authority; the UI reconciles the ledger.
