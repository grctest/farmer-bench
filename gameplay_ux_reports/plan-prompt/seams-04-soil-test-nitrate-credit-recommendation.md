# Soil test, nitrate credit and recommendation chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Soil testing is a first-class Guided Farm chore and the results reach the inbox, but the nitrate credit, its freshness decay, the N recommendation and the harvest-quality payoff are never shown as a connected chain.

## What the prompt asks for

- The chain visible end to end: sample → lab result → nitrate credit → N recommendation → fertilizer order → crop quality.
- Everything derived from the measured, persisted result; never a typed nitrate number.
- Freshness: the credit decays with the test's age and the UI shows it shrinking.
- The credit applied exactly once per season, with a second settlement refused and explained.
- The recommendation subtracting the same credit the field shows.
- Fertilizer inventory and cash debited once, and harvest sufficiency/grade tied to net credited N.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Order a soil test with composite count, cost, ETA | partial | partial | partial | `soil-test` chore (`action-catalog.ts`); `soil_test` form; ETA only in result text |
| Result card with analytes and bands | no | partial | no | `get_soil_report` prose in `InboxCard`; no table with bands |
| Nitrate credit chip with freshness | no | no | no | No credit is projected or displayed |
| N recommendation card (need − credit) | no | no | no | `fertilise_field` form asks for a rate; no recommendation |
| Fertilizer order preview consuming the credit | partial | partial | no | `fertilise_field` chore + `PreviewResults`; no credit line |
| Credit settles once, second attempt refused | no | no | no | No settlement record is shown |
| Harvest quality tied to net N | no | partial | no | `harvest_field` result text in `JournalPanel`; no quality summary |
| Chain trace in AI cockpit | no | no | partial | `AIScreen` logs / `RunDetail` transcript |

## Gaps

- The field card in `SelectedEntity` shows crop, stage and acres only - no soil-test state, no credit, no recommendation.
- `get_soil_report` returns history as prose; there is no analyte table, 80% band, or conditions assessment.
- No component knows the nitrate credit or its half-life, so freshness cannot be shown or debated.
- The fertilizer action does not display which credit it assumed or whether the credit was consumed.
- Harvest quality is a result string, not a card connecting sufficiency and grade to net N.

## Proposed UX

- **Soil health card** on field detail and in the plan queue when a field nears planting: test status (not sampled / in lab / available / expired), sample date, result day and a `Test your soil` suggestion with cost and turnaround.
- **Result card:** a real table of analytes with value ± band, an unavailable state with reason, and one plain-language conclusion.
- **Nitrate credit chip:** credit in N units, age, a freshness bar with text ("22 days old - about half the credit remains") and the day it stops mattering.
- **N recommendation card:** `Crop need 160 - credit 40 = 120 lb/ac`, each term labelled, plus a `Why` expander with the same numbers.
- **Fertilizer preview:** product, quantity, inventory on hand, cash cost and `This order consumes the credit`.
- **Quality summary:** sufficiency gauge, grade and a sentence tying them to net credited N.
- **Primary flow:** field card says "No soil test this season" → order → wait for the result day → read the credit → open the recommendation → create the fertilizer order with the credit line → harvest summary closes the loop.

## Data and server needs

- Add a `soilTest` projection per field: latest test id, sampled day, result day, status, analytes `[{key, value, band, unit}]`, nitrateCredit, creditAgeDays, freshnessState, expiryDay, conditions note and settlement record.
- Add a `nitrogenRecommendation` projection: cropNeed, creditApplied, recommendedRate, unit and the source test id.
- Expose the credit consumption in the fertilizer preview `details` and the settlement inbox entry.
- Project harvest sufficiency/grade with the net-N explanation in the harvest inbox `details`.
- Keep lab draws, decay math and uptake/yield settlement engine-side.

## Accessibility

- Nutrient numbers carry units (kg/ha or lb/ac) and tabular figures.
- The freshness bar has a text equivalent with days.
- Analyte rows are a real table with headers; unavailable analytes are labelled, not blank.
- Recommendation terms are a labelled list; errors attach to the field or action that caused them.
- Reduced motion removes the decay animation; text and numbers remain.

## Acceptance criteria

- [ ] A student can sample a field, read the result and create a fertilizer order without reading JSON or a tool name.
- [ ] The nitrate credit comes from the measured result, never a typed value, and its freshness is visible.
- [ ] The recommendation subtracts the same credit the field shows.
- [ ] The credit settles once per season and a second attempt is refused with an explanation.
- [ ] A voided or stale result fails closed and suggests resampling.
- [ ] The fertilizer order debits inventory and cash once.
- [ ] Harvest quality visibly connects to the net credited nitrogen.
- [ ] The test record survives the tick and year boundary and is inspectable.

## Core dependencies (out of scope)

- Turnaround randomness, composite math, sampling-condition rules, credit decay, recommendation math, nutrient uptake and yield/quality settlement are engine-owned.
- Soil nutrient state is owned by the soil system; the UI reads and displays it.
- Product prices and availability come from the input market; the UI quotes them.
