# Soil test, nitrate credit and recommendation chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** A soil-test chore, a persisted lab result, a nitrate-credit-aware N recommendation and generic soil nutrient hints all exist, but the chain is invisible: there is no result card, no nitrate chip with freshness, no recommendation card showing the credit subtraction, and no harvest-quality sentence tying grade back to net credited N.

## What the prompt asks for

- A visible chain: sample -> lab result -> nitrate credit -> authoritative N recommendation -> fertilizer order -> crop quality.
- Everything derived from the persisted measured result; a typed nitrate number is never an input.
- Freshness taught as decay: the credit shrinks with test age under active growth, with a day it stops mattering.
- The credit applied exactly once per season; a second settlement adds nothing and says so.
- One source for credit and recommendation: the recommended N visibly subtracts the same credit the field shows.
- Fertilizer inventory and cash debited once, with the net credited N feeding uptake.
- A harvest payoff: sufficiency and grade reflect the net credited N.
- Guided Farm cards and chips, Manual panels, and an AI trace of order -> wait -> read -> recommend -> order fertilizer -> handle a stale result.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Order a soil test with composite count, cost and ETA | partial | partial | partial | `Soil test a field` chore (`action-catalog.ts:163-168`, tool `soil_test`); the generic schema form is the only surface; engine doc gives $15/composite and 1-3 business days (`field-work.ts:1032-1040`) |
| Lab result card with analytes and error bands | no | partial | no | Results persist as records and appear via `get_soil_report` (`observe.ts:906`); the field desk only buckets matching keys under a `Nutrients` hint group (`field-desk.tsx:84-90`) |
| Nitrate credit chip with freshness and expiry | no | no | no | Credit is computed server-side for the recommendation (`observe.ts:764-877`); no UI reads it as a chip |
| N recommendation card with `need - credit = rate` | no | partial | partial | `get_nitrogen_recommendation` tool (`observe.ts:691-877`); no catalog entry and no card; the fertilizer form is the generic action dialog |
| Credit applied once and stamped | no | partial | partial | Engine settlement path; no chip state, stamp or second-attempt copy in the UI |
| Fertilizer order preview: product, qty, cash, credit consumed | partial | partial | no | Generic dry-run preview in `action-dialog.tsx:249-270`; no credit line |
| Harvest quality tied to net N | no | partial | no | Harvest/quality records reach the field desk; no sufficiency-vs-net-N sentence |
| Field nutrient panel updates | partial | partial | no | `nutrientGauges` reads `soil`, `topsoil`, `soilTest`, `analytes` (`input-plan.ts:203-239`) and shows N/P/K status when a band is reported |
| Stale/voided result fails closed | no | partial | no | Engine codes only; no stale chip, no voided-nitrate explanation in the UI |

Legend: yes = the mode has a dedicated, legible surface; partial = reachable but generic, incomplete or raw; no = absent.

## Gaps

- The field desk has a hint group named `Nutrients` (`field-desk.tsx:84-90`) but no soil-test section: no sample date, lab status, result day, depth, cores or conditions note.
- There is no nitrate credit concept anywhere in `src/_astro/src`: grepping `nitrate` finds only the field hint regex (`field-desk.tsx:90`) and the input key matcher (`input-plan.ts:103`).
- No freshness or half-life display exists; a player cannot see the credit shrinking, so it will feel permanent and then silently vanish.
- `get_nitrogen_recommendation` and `get_soil_report` are not in `action-catalog.ts`, so Guided Farm cannot invoke them; only Manual's raw tool browser can.
- The fertilizer preview shows engine dry-run lines but not the credit it assumes, so the player cannot check `160 - 40 = 120`.
- There is no harvest-quality summary linking sufficiency or grade to the nitrogen that was actually available.
- A voided or stale result surfaces only as an engine code in the inbox, with no resample guidance and no link to the field history.
- The AI trace groups `soil_test` under `crops` (`decision-trace.ts:66`) with a call count, but shows no credit, recommendation or override.

## Proposed UX

- **Soil health card** on the field detail (above the nutrient panel): one status line `Not sampled this season | In the lab, due day 42 | Result available day 40 | Expired`, the composite count and cost, and a primary `Sample this field` button with `$15 per composite · results in 1-3 business days` before the order.
- **Sample confirmation:** acres -> composites -> total cost, the result ETA as a business-day date with weekends skipped, and a note that recent fertilizer, manure or heavy rain can void nitrate. Cash after is shown; the order posts once.
- **Result card** when the lab returns: a real table of analytes (value, unit, error band), a conditions assessment row, and a plain-language conclusion `Nitrate 38 kg/ha is usable; N recommendation will drop`. Unavailable analytes are labelled with the reason, never blank.
- **Nitrate chip** beside the result: `Credit 40 kg N/ha · 22 days old · about half remains · stops mattering day 74`, with a small freshness bar whose text equivalent carries the days. It flips to `Applied day 51` once settled.
- **N recommendation card:** three labelled lines `Crop need 160`, `Nitrate credit - 40`, `Recommended 120 kg N/ha`, and a `Why` expander repeating the same numbers with the source of each. If no valid test exists, the card says `No credit: using 160`.
- **Fertilizer preview:** product, quantity, inventory on hand, cash cost, and `This order consumes the 40 kg credit`. A second order after settlement shows `Credit already applied - full rate`.
- **Harvest quality summary:** a sufficiency gauge, grade, and one sentence: `Grain protein reflects 118 kg N available (160 need - 42 credited from your day-40 test)`.
- **Primary flow:** field card says `No soil test` -> sample -> ETA date -> result card and chip -> recommendation drops -> create fertilizer order -> credit stamps applied -> harvest summary closes the loop.

## Data and server needs

- Add a typed `soil` block to the field view or `CropDeskView` (`protocol.ts:964-966`): `testId`, `sampledDay`, `resultDay`, `status`, `composites`, `costCents`, analytes with `{value, unit, errorBand}`, `conditionsNote`, `nitrateCredit: {kgHa, ageDays, halfLifeDays, expiresDay, appliedDay | null}`, and `recommendation: {cropNeed, credit, rate, source}`.
- Project the shared nitrate-credit model once (`observe.ts:764-877`) so the chip and the recommendation read the same object; never let the client recompute a second number.
- Put `get_soil_report`, `get_nitrogen_recommendation` and the fertilizer work-order action in the catalog with field prefills and the credit line in the preview details.
- Surface the settlement stamp and the second-attempt refusal from the engine in `TurnResult.details`.
- Add the harvest sufficiency and grade basis to the field/crop record projection so the payoff sentence uses settled values.

## Accessibility

- Analyte rows are a real table with headers, units and tabular figures; unavailable rows say `not measured` rather than rendering blank.
- The freshness bar has a text equivalent with the age and the expiry day; colour is never the only signal.
- Recommendation terms are a labelled list, read in order, so `160 - 40 = 120` survives a screen reader.
- Errors attach to the field or the sampling action that caused them, with a plain cause and next step.
- Reduced motion removes the decay animation and the chip pulse; the numbers and the day remain.

## Player mental model and learnability

- **Prerequisites:** the student knows nitrogen fertilizer costs money and that a field can be sampled.
- **Likely misconception:** the test permanently raises the nitrate credit. The chip must carry the half-life note and the day it stops mattering from the first reveal.
- **First success:** sample a field, read the result, and watch the recommended N drop by the credit on the recommendation card.
- **Teaching order:** sample, read the analytes, see the credit, read the recommendation, order fertilizer, see the harvest payoff.
- **Safe practice:** the sample dialog previews composites, cost and ETA; the credit is stamped applied exactly once and a second attempt is refused.

## Usability risks

- **Sampling after fertilizer, manure or heavy rain** - prevention: the conditions note before the order; recovery: a voided-nitrate message with resample guidance.
- **Trusting a stale credit** - prevention: the freshness bar with the `stops mattering` day; recovery: the recommendation stops subtracting it and says `No credit`.
- **Settling the credit twice** - prevention: the chip flips to `Applied day X` and a second attempt is refused; recovery: a link to the field nutrient history.
- **Typing in a nitrate number** - prevention: no input exists; the result card is read-only from the persisted lab result.
- **Reading an 80% error band as a precise number** - prevention: the band is shown with the value and labelled `measured range`; recovery: the recommendation notes which value it used.

## Emotional experience and pacing

- **Before:** curiosity - will the test pay for itself?
- **During:** patient waiting for the lab, then a satisfying reveal.
- **After:** confidence in the fertilizer order and pride at the harvest summary.
- **Peak and ending:** the recommendation dropping because of the credit is the peak; the harvest quality summary is the ending. Remove distrust of hidden math by always showing the subtraction.

## Juice and feedback moments

- **Lab result arrives** (level 2): the analyte rows fill with values and bands and the credit chip appears; reduced motion: instant values; sound: none.
- **Credit applied** (level 2): the chip stamps `Applied` and the field N bar rises to the settled value; reduced motion: instant; sound: a stamp, opt-in.
- **Recommendation updates** (level 1): the subtraction line resolves to the new rate without moving the other terms; reduced motion: final line; sound: none.
- **Harvest payoff** (level 3): the sufficiency gauge and grade settle together with the net-N sentence; reduced motion: final values; sound: a paper rustle, opt-in.

## Open questions

- Does a student actually feel the credit decay, or is it just a number moving?
- Is the 80% error band too wide to trust, or exactly the honesty we want?
- Should the harvest summary mention the test at all, or only the net credited N?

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

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The field desk has a hint group named `Nutrients` (`field-desk.tsx:84-90`) but no soil-test section: no sample date, lab status, result day, depth, cores or conditions note. - still open
  - There is no nitrate credit concept anywhere in `src/_astro/src`: grepping `nitrate` finds only the field hint regex (`field-desk.tsx:90`) and the input key matcher (`input-plan.ts:103`). - still open
  - No freshness or half-life display exists; a player cannot see the credit shrinking, so it will feel permanent and then silently vanish. - still open
  - `get_nitrogen_recommendation` and `get_soil_report` are not in `action-catalog.ts`, so Guided Farm cannot invoke them; only Manual's raw tool browser can. - still open
  - The fertilizer preview shows engine dry-run lines but not the credit it assumes, so the player cannot check `160 - 40 = 120`. - still open
  - There is no harvest-quality summary linking sufficiency or grade to the nitrogen that was actually available. - still open
  - A voided or stale result surfaces only as an engine code in the inbox, with no resample guidance and no link to the field history. - still open
  - The AI trace groups `soil_test` under `crops` (`decision-trace.ts:66`) with a call count, but shows no credit, recommendation or override. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
