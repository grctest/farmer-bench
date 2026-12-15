# Water-quality ecosystem program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-04-eco-water-quality.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine measures water-quality credits from a real filed soil test in `lb-N-reduced`, pays at a published rate and blocks stacking, but the dashboard has no water-quality card, no soil-test freshness chip, no nitrate evidence panel and no receipt that converts pounds of nitrogen into dollars.

## What the prompt asks for

- Enroll nutrient-management acres with the practice, eligible crops, contract term and per-acre fee clear before committing.
- Anchor the claim to a real soil test: the player samples, waits for the lab and the measured nitrate is the evidence - no typed claim.
- Teach the unit: credits are `lb-N-reduced` per acre-year and the payment panel converts them to dollars at the published rate.
- Show the three-year permanence term and what leaving early cost.
- Prevent stacking the same acre-year under carbon or biodiversity credits.
- Reward the stewardship story: less nitrogen lost, same or better crop, a real payment.
- Guided Farm: an Ecosystem card focused on water quality, a "Your nitrogen balance" summary, the wizard, a soil-test evidence chip and the contract timeline.
- Manual: Records -> Programs -> Ecosystem hub -> Water quality, field detail Nutrients + Ecosystem tabs, the soil-test panel and the ledger receipt.
- AI cockpit: a trace of eligibility, soil-test order and wait, evidence filing, then enroll or verify, with rejections spelled out.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Find the water-quality program with unit, rate, term and fee | partial | partial | partial | Programs desk groups records by kind (`programs-desk.tsx:622-669`); the catalog holds the terms (`data/ecosystem-markets/programs.json`); nothing renders `lb-N-reduced`, the rate or the fee |
| Check eligibility with the practice or crop reason | no | no | partial | Wizard lists every field without eligibility (`program-application-wizard.tsx:186-205`); engine rejects with `FIELD_PRACTICE_INELIGIBLE` (`programs.ts:1548-1551`); generic explanation (`language.ts:120-121`) |
| Order a soil test with cost and result date | partial | partial | partial | `soil_test` is a catalog action (`action-catalog.ts:323-327`); the generic dialog shows the tool's own inputs and receipt (`action-dialog.tsx:86-457`); no composite stepper, turnaround date or business-day label |
| Soil-test evidence chip (fresh / aging / stale / missing) | no | no | partial | Evidence validity is engine-side (`ecosystem-markets.ts:332-355`, `:508-516`); no chip reads `sampleDay`, result day or expiry |
| Enroll with acres, fee total, term and stacking result | partial | partial | partial | Wizard preview repeats only generic plan lines (`program-application-wizard.tsx:106-137`, `program-plan.ts:127-164`); term selector absent; confirm opens the tool (`:81-86`) |
| Verify credits with a readiness line | no | no | partial | `verify_ecosystem_credits` exists (`advanced-systems.ts:2129-2211`); a missing soil test is rejected as `missing_soil_test` (`ecosystem-markets.ts:508-516`) with no UI reason |
| Payment receipt in `lb-N-reduced` and dollars | partial | partial | partial | Generic receipt prints up to four cents fields (`action-dialog.tsx:883-975`); no credit unit, rate conversion or uncertainty line |
| Three-year term and exit clawback preview | no | no | partial | Cancel tool posts the clawback (`programs.ts:1689-1815`); a clawback row appears only if the record reports it (`program-plan.ts:228-283`) |
| Stacking conflict with carbon or biodiversity explained | partial | no | partial | Plan warns on shared field ids (`program-plan.ts:166-183`); engine blocks (`programs.ts:1593-1601`); no panel shows the other contract |
| AI trace of soil-test read, evidence and verify | no | no | partial | Ecosystem tools are not mapped in `decision-trace.ts` (`:3-95`); the trace groups them as `other` |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No water-quality card or nitrogen-balance summary.** The only program surface is the generic list (`programs-desk.tsx:604-673`); the market desk shows a raw ecosystem slice (`market-desk.tsx:1154-1158`, `observe-views.ts:1790-1806`).
- **No soil-test panel on the field desk.** The only path to `soil_test` is the action dialog (`action-catalog.ts:323-327`); there is no field Nutrients/Ecosystem tab, no sample date, no result day and no composite count.
- **No freshness chip.** `ecosystemEvidenceForField` already decides whether a test is current and unexpired (`ecosystem-markets.ts:332-355`), but the result is only a rejection code.
- **No nitrate unit anywhere.** `lb-N-reduced`, the 12-per-acre-year rate and the 900-cent price are never shown (`ecosystem-markets.ts:40-46`); the wizard has no unit-aware line (`program-plan.ts:140-143`).
- **No void-nitrate explanation.** The 28-day and rain rules are engine-owned, but no player-facing message exists; `language.ts` has no soil-test code at all (`language.ts:97-124`).
- **No term choice.** The three-year term and the one-season option (`ecosystem-markets.ts:36`) are invisible in the wizard.
- **No stacking panel.** Conflicts appear as `PROGRAM_CONFLICT` text (`language.ts:101-102`) or a shared-field warning (`program-plan.ts:175-182`).
- **No receipt reconciling units to dollars.** `ecosystemSettlementCents` converts credits to cash (`ecosystem-markets.ts:380-385`) but the generic receipt only prints raw cents keys (`action-dialog.tsx:883-975`).
- **Raw ids on player surfaces.** Application ids in mono (`programs-desk.tsx:582`, `:642`).
- **No teaching.** No water-quality objective (`tutorial.ts:97-173`), no glossary entry for nitrogen credit, and no hint (`hints.ts:3-42`).
- **AI trace is blind.** No ecosystem prefix in `decision-trace.ts` (`:3-95`).

## Proposed UX

- **Ecosystem income card (water quality focus):** practice badge `Nutrient management`, eligible crops, a measurement badge `Soil test`, the unit `lb-N-reduced / acre-year`, the rate, the three-year term and the fee, plus a "Your nitrogen balance" mini-summary (`soil N 34 lb/ac`, `credit estimate 12 lb-N x acres`) and a next-step line.
- **Soil-test panel (field -> Nutrients):** field picker, composite stepper 1-15 with the lab minimum as default, read-only `Cost $X` and `Result by day 148 (business days)`, the 28-day and heavy-rain rules stated before ordering, and a list of past samples with sample day, result and freshness.
- **Soil-test evidence chip:** `fresh - sampled 12 days ago` / `aging` / `stale - expires day 210` / `missing`, with a bar plus text and a link to the lab panel; the bar carries a text equivalent for screen readers.
- **Enrollment wizard:** eligible-field picker, acres, fee total that updates with acres, term radio (short-term vs three years), a stacking check row, and a plain permanence paragraph. The review block repeats acres, fee, term, expected `lb-N-reduced` with the caveat "depends on measured soil nitrate and freshness", the stacking result and the clawback rule before confirm.
- **Verify readiness:** `Evidence ready: soil test from day 132 (fresh). Practice recorded: yes.` or the exact missing item beside the button; a void test reads `no usable test`, never zero credits.
- **Payment receipt:** `12 lb-N-reduced x $9.00 = $108 gross`, registry fee, net, `counted in NAV: yes`, with the pounds and dollars side by side.
- **Contract detail:** status, acre-years, evidence history, verification history, payments, clawback projection and a year-by-year text timeline.
- **Manual path:** Records -> Programs -> Ecosystem hub -> Water quality, field Nutrients + Ecosystem tabs, and the ledger receipt.
- **AI cockpit:** one trace card for the sample -> wait -> file -> verify sequence, showing the soil-test day and whether the model waited for the turnaround.

## Data and server needs

- Project `get_ecosystem_markets` (`advanced-systems.ts:295-345`) with per-record unit, rate, term, fee, uncertainty, NAV and pending clawback.
- Publish the filed soil test (sample day, result day, expiry, nitrates) on the program record so the chip reads real values (`ecosystem-markets.ts:332-355`).
- Add a `verify` rejection projection that names `missing_soil_test` and its enabling action in plain words (`ecosystem-markets.ts:508-516`).
- Curate `enroll_ecosystem_market_season`, `verify_ecosystem_credits`, `settle_ecosystem_credits` and `cancel_ecosystem_enrollment` fields and labels; only settle is curated (`action-fields.ts:906-909`).
- Map ecosystem tools into `decision-trace.ts` so the sequence groups (`:3-95`).
- Publish a unit-aware settlement projection from `ecosystemSettlementCents` (`ecosystem-markets.ts:380-385`).

## Accessibility

- Keyboard path: card -> soil-test panel -> composite stepper -> order -> wizard field -> term -> fee lines -> confirm; Escape closes with a discard guard and focus returns to the opening card.
- All numbers use tabular figures with units (`lb-N-reduced`, `acres`, `$`, `days`); the rate conversion is written as a sentence, not only symbols.
- Freshness is a bar plus text, never colour alone; the chip's text is the screen-reader name.
- Status chips use text plus icon plus colour; the contract timeline is a text list with year labels.
- Reduced motion removes the progress animation but keeps status changes.
- At 360 px the chip, unit lines and receipt stack with no horizontal overflow; chips and rows are 44 px; axe is clean on card, wizard and receipt; visible labels match accessible names ("Order soil test", "Verify credits").

## Player mental model and learnability

- **Prerequisites:** the student knows fertilizer supplies nitrogen, that a soil test measures nitrate, and that a field is measured in acres.
- **Likely misconception:** a typed-in claim is evidence. The flow must show sampling, the lab wait and a measured nitrate result - and there is no nitrate input field anywhere.
- **First success:** order a soil test, read the nitrate credit, enroll one field, verify, and see `lb-N-reduced` converted to dollars.
- **Teaching order:** the nutrient-management practice, the soil test, the credit unit, the three-year term, stacking, then payment.
- **Safe practice:** the first test is on a small field and the wizard shows the per-acre fee before the player confirms.

## Usability risks

- **Sampling right after fertilizer or heavy rain** - prevention: the panel states the 28-day and rain rules before the order; recovery: a `no usable test` message with resample guidance.
- **Using a stale test** - prevention: the freshness chip decays visibly with the sample date; recovery: order a new test from the chip.
- **Confusing pounds of nitrogen with dollars** - prevention: both units appear side by side; recovery: the receipt reconciles `lb-N-reduced x rate` into net dollars.
- **Enrolling an acre-year that already earns carbon or biodiversity** - prevention: the stacking panel checks at enrollment; recovery: the other contract is shown.
- **Verify disabled with no visible reason** - prevention: the readiness line names the exact missing item beside the button; recovery: the chip links to the soil-test panel.
- **A missing nitrate reading read as zero credit** - prevention: the receipt says `no usable test`, never `0 lb-N-reduced`; recovery: resampling with the 28-day and rain rules.

## Emotional experience and pacing

- **Before:** curiosity about the nitrogen-balance idea.
- **During:** patience while the lab runs, then clarity when the credit appears.
- **After:** satisfaction that stewardship paid, and honesty when a test is void.
- **Peak and ending:** the receipt in both units and dollars is the peak; the year-by-year timeline is the ending. Remove spreadsheet confusion.

## Juice and feedback moments

- **Soil-test result** (level 2): the analyte rows fill in and the nitrate credit chip appears with its age; reduced motion: instant values; sound: none.
- **Credits verified** (level 3): the credit counts into the receipt and converts to dollars in one line; reduced motion: final values; sound: soft chime, opt-in.
- **Freshness decay** (level 1): the chip moves from fresh to stale with a text status; reduced motion: text only; sound: none.

## Open questions

- Is `lb-N-reduced` teachable on one screen, or does it need a worked example beside dollars?
- Should the 28-day sampling rule be a hard block or a warning with a reason?
- How much freshness decay is fair before a student feels punished for timing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can enroll a field and see the practice, unit, term and fee without JSON.
- [ ] The soil-test evidence is real, dated and freshness-weighted in the UI.
- [ ] Credits are displayed in `lb-N-reduced` and converted to dollars on the receipt.
- [ ] The three-year term and early-exit clawback are explained before enrollment.
- [ ] A stacking conflict with carbon or biodiversity is blocked and explained.
- [ ] Payment posts once per acre-year and the NAV change is visible.
- [ ] A stale or invalid test is shown as such, and the next action is offered.
- [ ] Contract, evidence and payments survive the year boundary and are inspectable.
- [ ] No raw tool name, JSON or field id appears on the card, wizard or receipt; every number carries its unit.
- [ ] The wizard previews acres, fee total, term, expected credit with its caveat, stacking result and clawback rule before confirm.
- [ ] Ordering a test and verifying credits each end in a receipt stage with a next step, and the NAV delta is announced.
- [ ] There is no nitrate input field; the freshness bar has a text equivalent and a void test reads `no usable test`, not zero.
- [ ] At 360 px the card and wizard have no horizontal overflow, targets are 44 px, axe is clean, and a test names the 28-day sampling rule path.

## Core dependencies (out of scope)

- Credit rate per unit, measurement uncertainty, freshness weighting, evidence resolution, clawback percentages, NAV valuation and multi-year accounting are engine-owned (`ecosystem-markets.ts:40-46`, `:332-355`, `:892`).
- Soil-test turnaround randomness, composite counts and sampling-condition rules come from the precision-agronomy systems; the UI reports them.
- The catalog's exact practice, crop and term definitions are content; the UI reads them and never hard-codes a program.
