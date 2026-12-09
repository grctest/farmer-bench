# Water-quality ecosystem program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-04-eco-water-quality.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Soil testing and ecosystem tools exist, but there is no water-quality card, soil-test evidence chip, freshness display, credit unit or contract timeline, so the nitrogen-stewardship story is invisible in the dashboard.

## What the prompt asks for

- Enroll nutrient-management acres with practice, eligible crops, term and per-acre fee explained before committing.
- Anchor the claim to a real soil test: sample, wait for the lab, use the measured nitrate as evidence, never a typed claim.
- Teach the unit `lb-N-reduced` per acre-year and convert credits to dollars on the payment panel.
- Show the three-year permanence term and the early-exit cost.
- Prevent stacking with carbon or biodiversity on the same acre-year.
- A "Your nitrogen balance" summary and a soil-test evidence chip with fresh / aging / stale / missing states.
- An AI trace of the model reading eligibility, ordering a test, waiting, filing evidence and verifying.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water-quality program card with practice, unit, rate, term | no | no | no | No ecosystem view; `get_ecosystem_markets` prose in `InboxCard` |
| Order and read a soil test | yes | yes | partial | `soil-test` chore in `action-catalog.ts`; `soil_test` form in `PlayScreen`; result via `get_soil_report` in `InboxCard` |
| Soil-test evidence chip with freshness | no | no | no | No freshness projection; `get_soil_report` returns history as text |
| Enroll with fee/term preview | no | partial | no | `enroll_ecosystem_market` / `enroll_ecosystem_market_season` forms; no preview layout |
| Verify credits in `lb-N-reduced` and convert to dollars | no | partial | no | `verify_ecosystem_credits` + `settle_ecosystem_credits` result text only |
| Three-year term and clawback explanation | no | partial | no | `cancel_ecosystem_enrollment` posts the clawback; no timeline |
| Stacking conflict blocked and explained | no | partial | no | `PROGRAM_CONFLICT` code rendered by `JournalPanel` |
| Nitrogen balance summary | no | no | no | No projection joins soil report, nutrient applications and credits |

## Gaps

- `GameScreen` has no Ecosystem card; the water-quality tools sit in `ToolIndexDialog` under humanized names.
- The soil-test result is only an inbox text blob; no chip, sample date, result day or freshness state exists in `TurnContext`.
- `PlayScreen` shows `get_soil_report` output as prose and has no field-level nutrient or ecosystem tab.
- Credits are never displayed in `lb-N-reduced`; there is no unit conversion or receipt.
- The stacking check is a post-submit refusal, not a pre-enrollment check.
- No component joins the recommendation and the credit, so the "same nitrogen, counted once" lesson cannot be shown.

## Proposed UX

- **Water-quality card** in the Ecosystem hub and as a Guided Farm suggestion once a nutrient-management or manure record exists: practice badge (`nutrient management`), eligible crops, measurement badge (`soil test`), unit `lb-N-reduced / acre-year`, published rate, three-year note, fee and my acres/credits.
- **Soil-test evidence chip:** fresh / aging / stale / missing with sample date, result day and a link to the soil panel. Freshness shown as a bar plus text ("fresh, sampled 12 days ago").
- **Nitrogen balance strip:** soil nitrate credit, applied N, crop requirement and net balance, with one sentence.
- **Enrollment wizard:** eligible fields, acres, fee total, term choice, stacking check result and a plain permanence paragraph.
- **Contract detail:** status, acre-years, evidence history, verification history, payments, clawback projection and a year-by-year text timeline.
- **Payment receipt:** `lb-N-reduced × rate`, gross dollars, registry fee, net and `Counted in NAV: yes/no`.
- **Primary flow:** notice the card → order a test from the chip → wait for the result day → enroll with the stacking check green → verify when the test is fresh → read the receipt in both units and dollars.

## Data and server needs

- Add the `ecosystem` projection described for the carbon program, including credit `unit` and `unitsCredited` so `lb-N-reduced` is a real value.
- Add a `soilTest` projection per field: latest result id, sampled day, result day, analytes with bands, nitrate credit, freshness state and expiry, invalidating conditions.
- Surface the stacking check as a read before enrollment (a query tool or a preview field), not only as a `PROGRAM_CONFLICT` refusal.
- Include the NAV delta and fee lines in the inbox `details` of verify/settle entries.
- Keep lab draws and hidden nitrate truth out of the payload; publish only the measured result and band.

## Accessibility

- Units always labelled (`lb-N-reduced`, acres, dollars) with tabular figures.
- Freshness is bar plus text, never colour alone.
- The contract timeline is a text list with year labels.
- Dialogs trap focus and return it; the payment receipt is announced.
- Reduced motion removes progress animations but not status changes.

## Acceptance criteria

- [ ] A student can enroll a field and see the practice, unit, term and fee without reading JSON or a tool name.
- [ ] The soil-test evidence is real, dated and freshness-weighted in the UI.
- [ ] Credits are displayed in `lb-N-reduced` and converted to dollars on the receipt.
- [ ] The three-year term and early-exit clawback are explained before enrollment.
- [ ] A stacking conflict with carbon or biodiversity is blocked and explained.
- [ ] Payment posts once per acre-year and the NAV change is visible.
- [ ] A stale or invalid test is shown as such, and the next action is offered.
- [ ] Contract, evidence and payments survive the year boundary and are inspectable.

## Core dependencies (out of scope)

- Credit rate per unit, measurement uncertainty, freshness weighting, evidence resolution, clawback percentages, NAV valuation and multi-year accounting are engine-owned.
- Soil-test turnaround randomness, composite counts and sampling-condition rules come from the precision-agronomy systems; the UI reports them.
- The catalog's exact practice, crop and term definitions are content.
