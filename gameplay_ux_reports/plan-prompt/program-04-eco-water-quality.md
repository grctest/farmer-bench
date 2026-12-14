# Water-quality ecosystem program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-04-eco-water-quality.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine enrolls, verifies against a real soil test, settles and cancels water-quality contracts, but the dashboard has no soil-test panel, freshness chip, unit display, contract timeline or payment receipt, so `lb-N-reduced` is never taught and the program is only a generic tool form.

## What the prompt asks for

- A water-quality card with the nutrient-management practice, eligible crops, `lb-N-reduced / acre-year` unit, published rate, three-year term, per-acre fee, my acres and my credits.
- A "Your nitrogen balance" summary that ties the recommendation and the credit to one source ("same nitrogen, counted once").
- A soil-test evidence chip that shows fresh / aging / stale / missing with the sample date, the result day and a link to the lab panel.
- An enrollment wizard with acres, fee total, term choice, stacking check and a plain-language permanence paragraph.
- A verify verb that pays in `lb-N-reduced` and a receipt that converts units to dollars at the published rate, with the NAV effect.
- A contract detail with status, acre-years, evidence history, verification history, payments, clawback projection and a year-by-year timeline.
- A stacking panel that blocks a carbon or biodiversity claim on the same field-year.
- Honest failure: no practice, missing or stale test, a test voided by recent fertilizer or heavy rain, duplicate enrollment, stacking conflict, expired contract, clawback banner.
- An AI trace that shows reading eligibility, ordering a test, waiting for the result, filing it and enrolling or verifying, with rejections spelled out.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water-quality card with unit, rate, term, fee, credits | no | partial | no | No ecosystem component exists in `src/_astro/src`; the catalog row is `programs.json:22-39` and the market desk shows only a fact slice of `sales.ecosystem` (`market-desk.tsx:731`) |
| Nitrogen-balance summary | no | partial | no | `FieldDesk` derives nutrient hints from field observations (`field-desk.tsx:80-96`); there is no program link and no shared-source line |
| Soil-test evidence chip with freshness | no | partial | no | Soil tests are generic records and a generic tool (`field-work.ts:1032-1037`); freshness math exists only in the engine (`soil-test.ts:475-522`) and is never shown |
| Enrollment wizard with term and permanence | no | partial | no | `ProgramApplicationWizard` has program, acres and review only (`program-application-wizard.tsx:51-103`); term, fee total and permanence are absent from the plan (`program-plan.ts:112-198`) |
| Verify verb and unit-to-dollar receipt | no | partial | partial | `verify_ecosystem_credits` (`advanced-systems.ts:2052-2128`) and `settle_ecosystem_credits` (`advanced-systems.ts:2131-2212`) return units and `paymentCents`; the journal renders a code sentence and raw details (`journal-panel.tsx:159-224`) |
| Contract detail with timeline and clawback | no | partial | no | Enrollment stores `termYears` and end day (`ecosystem-markets.ts:152-191`); `programTimeline` reads dated fields only (`program-plan.ts:363-394`); no exit preview exists before `cancel_ecosystem_enrollment` (`tools/registry/programs.ts:1691-1812`) |
| Stacking conflict blocked and explained | no | partial | no | `ecosystemStackingConflict` (`ecosystem-markets.ts:288-299`) returns `PROGRAM_CONFLICT` (`tools/registry/programs.ts:1585-1601`); the client has no panel and `explainCode` falls back to a humanized code (`language.ts:32-38`) |
| Duplicate enrollment refused | no | partial | no | `ecosystemEnrollmentDuplicate` (`ecosystem-markets.ts:302-315`) returns `ALREADY_ENROLLED` with the existing record id (`tools/registry/programs.ts:1567-1584`); `ALREADY_ENROLLED` has no plain-language entry |
| AI trace of the cycle | no | no | partial | `DecisionTracePanel` aggregates tool counts and errors by domain (`decision-trace.ts:166-241`); the transcript shows calls, codes and summaries (`RunDetail.tsx:607-620`) |

Legend: yes = the mode has a working, feature-specific path; partial = reachable only through a generic desk, form or trace; no = no mode-specific support.

## Gaps

- The soil-test tool form is a generic schema with dozens of fallback keys (`input-schema-fallbacks.json`, `fallbackArgKeysFor`) rather than a sampling panel that states the composite cost, the turnaround and the 28-day and rain rules before the order.
- The 28-day-after-fertilizer and heavy-rain invalidation rules exist as engine warnings (`soil-test.ts:288-311`) but are only visible in the raw tool result, after the money is spent.
- `filedSoilTestForYear` accepts any result-available test from the current year (`soil-test.ts:451-459`); the freshness factor that attenuates nitrate is applied to the agronomic credit (`soil-test.ts:475-522`), not to the ecosystem evidence, and the UI shows neither.
- `lb-N-reduced` appears in the catalog (`programs.json:34`) but in no frontend file; `EngineSlice` prints keys like `records` and `verifiedCredits`, not units or rates (`market-depth.tsx:614-638`).
- Water-quality records project as kind `record` (`records.ts:218-222`) and do not match `ProgramsDesk`'s `PROGRAM_KIND` (`programs-desk.tsx:29-32`), so the hub cannot list them.
- The ecosystem slice hardcodes `settlementQuoteCents: 0` and `evidenceLogged: 0` (`observe-views.ts:1365-1367`), so the one place credits appear actively misreports them.
- No dollar conversion is shown anywhere: `ecosystemCreditPaymentCents` (`ecosystem-markets.ts:762-770`) and `ecosystemNavCents` (`ecosystem-markets.ts:772-782`) run in the engine but never reach a receipt.
- The glossary has no entry for soil test, `lb-N-reduced`, nutrient management, registry fee, term or clawback (`glossary.ts` has only cover-crop and easement entries at `:64-68` and `:366-370`).
- `hints.ts` has no soil-testing or program hint (`hints.ts:3-32`), and `suggestions.ts` never proposes a soil test or an evidence deadline (`suggestions.ts:307-320`).
- There is no representation of the three-year term as years remaining, and no text-list equivalent of a contract timeline.

## Proposed UX

- **Water-quality card** (Ecosystem hub row, and a Guided card when a nutrient-management record exists): `🧪 nutrient management` badge, eligible-crop chips, `lb-N-reduced / acre-year`, the published `$` rate per unit, "3-year term", per-acre fee, my acres and my pending/paid credits.
- **Nitrogen balance summary:** one line tying the soil-test nitrate to both the fertilizer recommendation and the credit: "Soil test day 132: 18 lb N/acre available. Recommended 120 lb N. Water-quality credit counts the reduction once." A "where this number comes from" expander lists the test, the rate and the credit.
- **Soil-test chip:** fresh / aging / stale / missing with the sample date, the result day and a bar that decays by days; selecting it opens the lab panel with composites, analytes, invalidated analytes and the next action.
- **Order test panel:** composite count, `$15 per composite`, expected result in 1-3 business days, and the two condition rules stated before the order ("Sampled within 28 days of fertilizer or manure, or after >50 mm of rain in 7 days, voids nitrate").
- **Enrollment wizard:** field picker with ineligible reasons, acres, fee total, short-term vs three-year term, stacking-check row and a permanence paragraph ("Leaving before the term ends returns credits already paid").
- **Contract detail:** status chip, acre-years, evidence list (soil test with date and age, practice record), verification history, payments and a year-by-year text timeline.
- **Payment receipt:** `N lb-N-reduced × $0.09 = gross`, registry fee, net, and `Counted in NAV: yes`.
- **Primary flow:** (1) the card names the practice and shows the test missing; (2) Order soil test states cost and rules; (3) the result fills the lab panel and the chip turns fresh; (4) Enroll shows fee and term; (5) Verify previews the credit; (6) the receipt reconciles units to dollars; (7) the timeline offers Exit with a clawback preview.

## Data and server needs

- Add a `waterQuality` projection (or extend the `ecosystem` desk slice) with the program terms (`credit_unit`, `credit_price_cents`, `contract_years`, `registry_fee_cents_per_acre`), the record's credits, fee, quote, status and term end, plus a per-year timeline.
- Project the field's latest soil test with `sampledAt`, `availableAt`, invalidated analytes, composite count and nitrate, plus the days-to-expiry, instead of leaving it to the generic record walk (`records.ts:218-222`).
- Fix `settlementQuoteCents: 0` and `evidenceLogged: 0` in `observe-views.ts:1365-1367`.
- Surface `get_soil_report` (`observe.ts:901`) and `get_soil_status` (`observability.ts:2297`) as structured context or inbox details so the lab panel does not parse prose.
- Add a deadline row for the soil-test expiry and the contract year end (the contract end already exists at `observe-alerts.ts:947-964`).
- Include the nitrate credit with its `freshnessFactor` and `ageDays` (`soil-test.ts:475-522`) so the UI can label a decaying estimate honestly.
- Keep the sampling reliability inputs (water and weather history) in the payload; keep hidden draws and seeds out.

## Accessibility

- Units are always labelled: `lb-N-reduced`, acres and dollars; all figures use tabular numerals.
- Freshness is a bar plus text ("fresh, sampled 12 days ago"), never colour alone.
- The contract timeline is a text list with year labels.
- Dialogs trap focus and return it; the receipt is announced politely.
- Errors attach to the composite count, field or evidence row that caused them.
- Reduced motion removes progress animations but keeps every status change and the final numbers.

## Player mental model and learnability

- **Prerequisites:** the student knows fertilizer supplies nitrogen, that a soil test measures nitrate, and that a field is measured in acres.
- **Likely misconception:** a typed-in claim is evidence. The flow must show sampling, the lab wait and a measured nitrate result - there is no nitrate input field.
- **First success:** order a soil test, read the nitrate credit, enroll one field, verify, and see `lb-N-reduced` converted to dollars on the receipt.
- **Teaching order:** the nutrient-management practice, the soil test, the credit unit, the three-year term, stacking, then payment.
- **Safe practice:** the first test is on a small field and the wizard shows the per-acre fee before confirming.

## Usability risks

- **Sampling right after fertilizer or heavy rain** - prevention: the order panel states the 28-day and rain rules before the order; recovery: a voided-nitrate message with resample guidance.
- **Using a stale test** - prevention: the freshness chip decays visibly (fresh, aging, stale) with the sample date; recovery: order a new test from the chip.
- **Confusing pounds of N with dollars** - prevention: both units appear side by side on the receipt; recovery: the receipt reconciles `lb-N-reduced × rate` into net dollars.
- **Enrolling an acre-year that already earns a carbon or biodiversity credit** - prevention: the stacking panel checks at enrollment; recovery: the other contract is shown so the player can choose.
- **Trusting a credit quote of zero** - prevention: never render the hardcoded `settlementQuoteCents: 0` as a real quote; show "quote pending" until the engine has one (`observe-views.ts:1365-1367`).

## Emotional experience and pacing

- **Before:** curiosity about the "nitrogen balance" idea.
- **During:** patience while the lab runs, then clarity when the credit appears.
- **After:** satisfaction that stewardship paid, and honesty when a test is void.
- **Peak and ending:** the payment receipt in both units and dollars is the peak; the year-by-year contract timeline is the ending. Remove spreadsheet confusion.

## Juice and feedback moments

- **Soil-test result** (Guided Farm level 2, Manual 1, AI cockpit 0): the analyte rows fill and the nitrate chip appears with its age; reduced motion: instant values; sound: none.
- **Credits verified** (Guided Farm level 3 as a rare milestone, Manual 1, evidence 0): the credit counts into the receipt and converts to dollars in one line, ending exactly on the settled values; reduced motion: final values; sound: soft chime, opt-in.
- **Freshness decay** (Guided Farm level 1, Manual 1): the chip slides from fresh to stale as days pass with a text status; reduced motion: text only; sound: none.

## Open questions

- Is `lb-N-reduced` teachable on one screen, or does it need a worked example beside dollars?
- Should the 28-day sampling rule be a hard block or a warning with a reason?
- How much freshness decay is fair before a student feels punished for timing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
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
- The catalog's exact practice, crop and term definitions are content; the UI reads them and never hard-codes a program.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The soil-test tool form is a generic schema with dozens of fallback keys (`input-schema-fallbacks.json`, `fallbackArgKeysFor`) rather than a sampling panel that states the composite cost, the turnaround and the 28-day and rain rules before the order. - still open
  - The 28-day-after-fertilizer and heavy-rain invalidation rules exist as engine warnings (`soil-test.ts:288-311`) but are only visible in the raw tool result, after the money is spent. - still open
  - `filedSoilTestForYear` accepts any result-available test from the current year (`soil-test.ts:451-459`); the freshness factor that attenuates nitrate is applied to the agronomic credit (`soil-test.ts:475-522`), not to the ecosystem evidence, and the UI shows neither. - still open
  - `lb-N-reduced` appears in the catalog (`programs.json:34`) but in no frontend file; `EngineSlice` prints keys like `records` and `verifiedCredits`, not units or rates (`market-depth.tsx:614-638`). - still open
  - Water-quality records project as kind `record` (`records.ts:218-222`) and do not match `ProgramsDesk`'s `PROGRAM_KIND` (`programs-desk.tsx:29-32`), so the hub cannot list them. - still open
  - The ecosystem slice hardcodes `settlementQuoteCents: 0` and `evidenceLogged: 0` (`observe-views.ts:1365-1367`), so the one place credits appear actively misreports them. - still open
  - No dollar conversion is shown anywhere: `ecosystemCreditPaymentCents` (`ecosystem-markets.ts:762-770`) and `ecosystemNavCents` (`ecosystem-markets.ts:772-782`) run in the engine but never reach a receipt. - still open
  - The glossary has no entry for soil test, `lb-N-reduced`, nutrient management, registry fee, term or clawback (`glossary.ts` has only cover-crop and easement entries at `:64-68` and `:366-370`). - still open
  - `hints.ts` has no soil-testing or program hint (`hints.ts:3-32`), and `suggestions.ts` never proposes a soil test or an evidence deadline (`suggestions.ts:307-320`). - still open
  - There is no representation of the three-year term as years remaining, and no text-list equivalent of a contract timeline. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
