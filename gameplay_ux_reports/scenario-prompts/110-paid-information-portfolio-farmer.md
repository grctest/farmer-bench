# Paid-information portfolio - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/110-paid-information-portfolio-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Info desk already renders installed sensors, a coverage matrix, subscriptions with an expiry warning, advice reads with bands and expiry, forecast skill and strip-trial intervals, but there is no portfolio table with before/after bands, no freshness strip, no decision ledger, no trial-to-decision link, and buying, subscribing and trialling are specialist-only forms.

## What the prompt asks for

- Buy and bind information: sensors and feeds cost real cash, attach to a field or source, and never take a price from the player.
- Tighten only what you cover: each asset narrows the band it owns and never discloses the hidden truth.
- Test forecasts: submit a prediction and have it scored against what happened, with the horizon published.
- Run a trial: a strip trial returns a confidence interval usable in a real input decision.
- Mind freshness: expired feeds and stale advice say so and point at the renewal.
- Settle the cost: information spending posts once and reconciles with NAV; a value-of-information figure appears only if the engine can price it.
- An Information desk with a portfolio table, band-comparison card, freshness strip, forecast scorecard, trial card, decision ledger and empty state.
- Suggestion cards when a feed expires or a band is wide; journal and inbox lines for purchases and scores.
- Manual: info-economy tool group with field and source pickers instead of free-text ids.
- AI cockpit: an information view of purchases, multipliers in force, stale-feed refusals and rejected calls with codes.
- Warnings: feed expired, duplicate sensor on the same field, trial inconclusive, forecast horizon passed without scoring.
- Never hide that a band is an estimate, that the hidden truth is never shown, or that a subscription renews on a date; always separate spend (settled) from value (estimated or unavailable).
- Accessibility: bands as numbers plus a sentence, no color-only freshness, units, text explanations beside scores, reduced motion, 8th-grade copy with confidence interval, fidelity and value of information explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Portfolio table: asset, coverage, band before/after, cost, freshness, expiry | partial | partial | partial | `info-desk.tsx:468-691` lists sensors, coverage and subscriptions; `sensor-plan.ts:69-180` has no before/after band |
| Buy a sensor, bind it to a field | partial | yes | no | `buy_sensor` (`info-economy.ts:274-410`) is an unmapped specialist row; no `buy_sensor` in `action-catalog.ts` |
| Subscribe to a feed with a renewal date | partial | yes | no | `subscribe` (`info-economy.ts:453`); expiry shown at `info-desk.tsx:580-643`; no cancel verb in the UI |
| Band-comparison card (wide vs narrow, both estimates) | partial | partial | no | `readBands` (`sensor-plan.ts:282-330`) renders current value/band/status only (`info-desk.tsx:399-453`) |
| Freshness strip: fresh / ageing / stale as words plus age | partial | partial | partial | Expiry banner only for `daysLeft <= 14` (`info-desk.tsx:235-237,587-611`); no banded strip |
| Forecast scorecard per submission with outcome and skill | partial | partial | partial | Aggregate table `info-desk.tsx:734-791` from `forecastSkill` (`sensor-plan.ts:385-426`); no per-row outcome |
| Trial card with interval, spans-zero wording, decision link | partial | partial | partial | `info-desk.tsx:794-842`, `stripTrial` (`sensor-plan.ts:342-375`); no "spans zero" and no decision link |
| Decision ledger: asset -> decision -> result | no | no | no | No component or plan module |
| Empty state | partial | no | no | Per-section empties at `info-desk.tsx:474-478,581-584,647-650,735-738,795-798` |
| Suggestion cards on expiry or wide band | no | no | no | `suggestions.ts:97-341` has no information branch |
| Journal/inbox lines for purchases and scores | partial | partial | partial | Inbox entries exist via `InboxEntryView` (`protocol.ts:1179-1189`); no information-specific line |
| Hidden truth never shown, bands labelled estimate | partial | partial | partial | Advice reads carry an `estimate` label (`info-desk.tsx:663-665`); sensor bands are unlabelled |
| NAV reconciliation of information spend | partial | partial | partial | Sensor residual note `info-desk.tsx:246-264,532-537`; no year-boundary reconcile |
| Value-of-information readout, or "unavailable" | no | no | no | `get_value_of_information` (`info-value.ts:80`) is unmapped and unrendered |
| Duplicate active sensor refused in the UI | no | partial | no | Engine-side refusal only; no row highlight |
| Rejected call with code and next action | yes | yes | partial | `outcome-banner.tsx`; `language.ts:3-38` |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- The `information` desk slice is `unknown` (`protocol.ts:943`), so `info-desk.tsx:238-239` reads `context.desks?.information` as a loose record and every card is a heuristic over records rather than a typed portfolio.
- No portfolio table: the desk has separate "My sensors", "Subscriptions" and "Advice reads" blocks (`info-desk.tsx:468-691`), each missing cost, purchase date or band before/after.
- No band-comparison card: `readBands` (`sensor-plan.ts:282-330`) produces one row per analyte with its current band, never the wide/narrow pair, and `info-desk.tsx:399-453` renders it without an "estimate" label.
- Freshness is binary: only a `daysLeft <= 14` banner (`info-desk.tsx:235-237`), no `fresh / ageing / stale` words with an age in days and a renew action.
- Forecast scoring is aggregate (`sensor-plan.ts:385-426`): no per-forecast horizon, realised outcome or plain-language skill line; pending forecasts have no "horizon passed, not scored" row.
- Strip trials show interval, confidence and replicates (`info-desk.tsx:821-839`) but never say whether the interval spans zero, and there is no "use in a decision" link.
- No decision ledger, so information spend never connects to the sale or input it informed.
- `buy_sensor`, `subscribe`, `run_strip_trial`, `get_sensors`, `get_subscriptions`, `get_trial_results`, `get_forecast_calibration` and `get_value_of_information` are specialist rows; only `submit_forecast` is mapped (`action-catalog.ts:590-595`).
- No cancel-subscription verb is surfaced (`subscribe` at `info-economy.ts:453`; the desk only warns).
- No suggestion card for an expiring feed or a wide band; `suggestions.ts` has no information branch.
- Sensor duplicate refusal is not shown: no highlighted existing row.
- `get_value_of_information` exists (`info-value.ts:80`) but the UI never says `unavailable` - it simply omits the concept.

## Proposed UX

- **Information desk header**: five compact chips already exist (`info-desk.tsx:285-296`); add a spend line `This season: $1,240 spent · $0 priced value · 2 assets renew this month`.
- **Portfolio table** (one row per active asset): name and id, type icon, what it covers, `Band: 45-55% -> 48-52%` as estimates, cost, purchased, freshness word with age, expiry, and a row menu (`Renew`, `Cancel`, `Place`, `Use in decision`).
- **Band-comparison card** on row select: the same value twice - `Without asset: 40-60% (estimate)` and `With asset: 48-52% (estimate)` - plus `The true value is never shown; a band is what the farm knows.`
- **Freshness strip**: three words with ages - `Fresh: 3` / `Ageing: 1 (18 days)` / `Stale: 1 (3 days past)` - each clickable to filter the table.
- **Forecast scorecard**: per submission - variable, horizon, your value, realised outcome on its day, error, and a plain sentence (`You were 12c high; the market closed at 402c`). Pending rows say `Horizon passed - not scored yet` with a date.
- **Trial card**: treatment vs check, interval, `The interval spans zero - no clear winner`, confidence, replicates needed, and a `Use in a decision` link that opens the relevant input or sale form with the trial id attached.
- **Decision ledger**: asset, decision it informed, date, realised result, and `Value: unavailable` when the engine cannot price it - never a UI estimate.
- **Empty state**: `No information assets. A sensor on one field is the cheapest first purchase; a feed adds market context.`
- Primary flow: Info -> portfolio -> `Add` -> pick sensor type and field -> preview (cash, coverage, expected narrowing as an estimate, expiry, decisions it could inform) -> confirm -> row with band before/after -> make the sale -> link it in the ledger.

## Data and server needs

- A typed `InformationDeskView` replacing the `unknown` at `protocol.ts:943`: `assets[] {id, kind, covers, bandBefore?, bandAfter?, costCents, purchasedDay, expiresDay, freshness}`, `forecasts[] {id, variable, horizonDays, submittedValue, realisedValue?, error?, scoredDay?}`, `trials[] {id, fieldId, treatment, check, intervalLow, intervalHigh, confidence, spansZero, decisionLink?}`, `decisionLedger[] {assetId, decisionId, day, realisedCents?}`, `valueOfInformationCents?: number`.
- Map `buy_sensor`, `subscribe`, `run_strip_trial`, `get_value_of_information` and `get_forecast_calibration` into `action-catalog.ts` with field/source pickers and previews.
- `PreviewResult.details`: cash cost, coverage, band narrowing (labelled estimate), expiry and the decision classes it could inform.
- Subscription renewal and expiry fields come from `subscriptionStatus` (`sensor-plan.ts:155-180`); costs and multipliers stay engine authority.
- Keep the hidden truth off the wire: only bands and labels, per the prompt's redaction goal.

## Accessibility

- Bands are numbers plus a sentence (`45-55% moisture, estimate`), never a shaded bar alone; `info-desk.tsx:195-203` already formats ranges as text.
- Freshness states carry a word and an age, not just a color.
- Units everywhere: % moisture, $/bu, days, dollars, with `tabular-nums`.
- Forecast and trial scores have a text explanation beside the number.
- Reduced motion removes band easing and score count-up; final numbers appear immediately (`juice.ts:8-21`).
- Keyboard: table row -> detail card -> action button; focus returns to the row.
- 8th-grade copy; confidence interval, fidelity and value of information added to `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** a measurement is not the truth, and advice can be out of date.
- **Likely misconception:** that more information always means more profit, or that a sensor reveals the exact value. The band card and the decision ledger correct both: information narrows a range and only pays when a decision uses it.
- **First success:** seeing a band narrow and making one better-timed sale with it.
- **Teaching order:** one sensor -> read the band -> make a decision -> a feed with lag -> a forecast -> a trial.
- **Safe practice:** practice mode with a cheap sensor and a forgiving market; a subscription can be cancelled before renewal and the stale label stays visible if it is not.

## Usability risks

- **The band is read as the true value** - prevention: every band is labelled an estimate and the truth is never displayed; recovery: an explainer shows why a range remains.
- **A subscription renews unnoticed** - prevention: the expiry date is on the row and a renewal warning precedes it; recovery: cancel before the date from the row menu.
- **A trial is over-read** - prevention: the interval and `spans zero` are shown in words; recovery: the trial explainer.
- **Trust risk: cost is settled but value is not** - prevention: the ledger separates spend from estimated value and shows `unavailable` when the engine cannot price it; recovery: the decision ledger lists what the information informed.

## Emotional experience and pacing

- **Before:** curiosity and a budget.
- **During:** analytical focus - each purchase is a small bet on a future decision.
- **After:** justification when a decision improves; buyer's remorse when a feed expires unused.
- **Peak and ending:** the peak is the first decision that visibly improves because of information (level 2); the ending is the season review of spend against outcomes. Remove spreadsheet fatigue: every row must lead to a decision.

## Juice and feedback moments

- **Band tightens** (level 1): the range shrinks to its new width with the numbers settling; reduced motion: final numbers; sound: none.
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
- [ ] A duplicate active sensor on the same field is refused with the existing row highlighted.
- [ ] Information costs reconcile with NAV at the year boundary.
- [ ] A value-of-information readout appears only if the engine publishes it, otherwise `unavailable`.
- [ ] A trial cannot be replayed for a second, different conclusion.

## Core dependencies (out of scope)

- Sensor, subscription and advice fidelity multipliers are engine rules; the UI shows the resulting bands and never the hidden truth.
- Purchase prices, renewal dates and lag are engine and catalog authority; the UI displays them.
- Forecast scoring and strip-trial statistics are engine models; the UI presents their published results.
- Information cost posting and NAV are engine authority; the UI reconciles the ledger.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; ~75 code sentences.
- **Still open:**
  - The `information` desk slice is `unknown` (`protocol.ts:943`), so `info-desk.tsx:238-239` reads `context.desks?.information` as a loose record and every card is a heuristic over records rather than a typed portfolio.
  - No portfolio table: the desk has separate "My sensors", "Subscriptions" and "Advice reads" blocks (`info-desk.tsx:468-691`), each missing cost, purchase date or band before/after.
  - No band-comparison card: `readBands` (`sensor-plan.ts:282-330`) produces one row per analyte with its current band, never the wide/narrow pair, and `info-desk.tsx:399-453` renders it without an "estimate" label.
  - Freshness is binary: only a `daysLeft <= 14` banner (`info-desk.tsx:235-237`), no `fresh / ageing / stale` words with an age in days and a renew action.
  - Forecast scoring is aggregate (`sensor-plan.ts:385-426`): no per-forecast horizon, realised outcome or plain-language skill line; pending forecasts have no "horizon passed, not scored" row.
  - Strip trials show interval, confidence and replicates (`info-desk.tsx:821-839`) but never say whether the interval spans zero, and there is no "use in a decision" link.
  - No decision ledger, so information spend never connects to the sale or input it informed.
  - `buy_sensor`, `subscribe`, `run_strip_trial`, `get_sensors`, `get_subscriptions`, `get_trial_results`, `get_forecast_calibration` and `get_value_of_information` are specialist rows; only `submit_forecast` is mapped (`action-catalog.ts:590-595`).
  - No cancel-subscription verb is surfaced (`subscribe` at `info-economy.ts:453`; the desk only warns).
  - No suggestion card for an expiring feed or a wide band; `suggestions.ts` has no information branch.
  - Sensor duplicate refusal is not shown: no highlighted existing row.
  - `get_value_of_information` exists (`info-value.ts:80`) but the UI never says `unavailable` - it simply omits the concept.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
