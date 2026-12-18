# Water-quality ecosystem program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-04-eco-water-quality.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported on the agronomy side, not on the credit chain.** The player can see soil-test and nitrogen information: a "Soil test a field" action exists (`src/_astro/src/game/action-catalog.ts:327-332`), a hint says "Soil test first so you apply the right nutrient" (`src/_astro/src/game/hints.ts:9`), and the crop desk renders a "Nitrogen planner" with soil nitrate, soil N, MRTN credits and an estimated rate cost (`src/_astro/src/components/game/crop-desk.tsx:1256-1371`; `src/_astro/src/game/input-plan.ts:527-656`). But the ecosystem-credit fantasy is absent: no water-quality card, no `lb-N-reduced` unit anywhere on a dashboard surface, no soil-test order form with composite count / result-by date, no freshness chip, no enrollment wizard with a stacking check, no verification receipt, and no permanence/clawback panel. `settle_ecosystem_credits` exposes only a field and a credit record (`src/_astro/src/game/action-fields.ts:933-936`). The result is a learnability failure: a student can farm nitrogen but cannot see that it earns a credit.

## What the prompt asks for

- Enrol nutrient-management acres with practice, eligible crops, term and per-acre fee clear before committing.
- Anchor the claim to a real soil test: sample, lab wait, measured nitrate — never a typed claim.
- Teach the `lb-N-reduced` per-acre-year unit and its dollar conversion on the receipt.
- Show the three-year permanence term and early-exit clawback.
- Prevent stacking the same acre-year under carbon or biodiversity credits.
- Reward the stewardship story: less nitrogen lost, same or better crop, real payment.
- Guided: Ecosystem card focused on water quality, "Your nitrogen balance" summary, enrollment wizard, soil-test evidence chip, contract timeline.
- Manual: Records → Programs → Ecosystem → Water quality, field Nutrients + Ecosystem tabs, soil-test panel, ledger receipt.
- AI cockpit: trace eligibility → order test → wait → file evidence → enrol/verify, with rejections spelled out.
- Loop: notice → prepare (test/practice) → choose → confirm → prove and get paid → stay honest.
- No nitrate input field; freshness bar with text equivalent; tabular units; keyboard-complete wizard; 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = carried end to end; **partial** = related surface exists but generic/incomplete; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil-test action exists | yes | yes | partial | "Soil test a field" with `targetArg: 'field_id'`, `targetEntity: 'field'` (`src/_astro/src/game/action-catalog.ts:327-332`) |
| Soil-test-first teaching hint | yes | n/a | no | "Soil test first so you apply the right nutrient. Excess nutrients can run off." (`src/_astro/src/game/hints.ts:9`) |
| Nitrogen / soil-N visible with units | yes | yes | partial | "Nitrogen planner" shows nitrate kg/ha, soil N lb/ac, MRTN band, credits and estimated cost (`src/_astro/src/components/game/crop-desk.tsx:1256-1371`; `src/_astro/src/game/input-plan.ts:527-656`) |
| Soil-test order form (composites, cost, result-by date) | no | no | no | No soil-test field metadata in `src/_astro/src/game/action-fields.ts`; the action only targets a field |
| Lab wait / result-day state | no | no | no | No pending-status surface for a soil test in the frontend |
| Freshness chip (fresh/aging/stale) with text | no | no | no | No freshness component for soil tests; only generic `NotPublished` for cache freshness (`src/_astro/src/components/common/game-ui.tsx:213`) |
| Water-quality card with `lb-N-reduced` unit and rate | no | no | no | No `lb-N-reduced` string in `src/_astro/src/components` or `src/_astro/src/game`; ecosystem programs have no card |
| Enrollment wizard with term, fee, stacking check | no | no | no | `ProgramApplicationWizard` is program-record → acres → review (`src/_astro/src/components/game/program-application-wizard.tsx:38-237`); generic stacking warning only (`src/_astro/src/game/program-plan.ts:168-185`) |
| "Verify credits" with readiness line | no | no | no | `verify_ecosystem_credits` appears only in tool data, not in any UI |
| Payment receipt in units and dollars + NAV delta | no | no | no | `settle_ecosystem_credits` fields are only `field_id`/`recordId` (`src/_astro/src/game/action-fields.ts:933-936`); NAV delta is generic (`src/_astro/src/game/program-plan.ts:566-595`) |
| Three-year term + clawback preview | partial | no | no | Generic timeline can show a clawback consequence when reported (`src/_astro/src/game/program-plan.ts:324-397`); no exit preview |
| "Same nitrogen, counted once" teaching beat | partial | partial | no | Credits are listed in the nitrogen planner (`src/_astro/src/components/game/crop-desk.tsx:1338-1346`) but never tied to an ecosystem claim |
| AI trace of test order / wait / verify | no | no | partial | Domain-grouped tool calls with rejection flags (`src/_astro/src/game/decision-trace.ts:175-248`) |

## Gaps

- No `lb-N-reduced` unit on any player surface: the credit is invisible even though the agronomy is visible. This is the central learnability gap.
- No soil-test order form — composites, cost and a business-day result date are not projected; the catalog action only carries a target field (`src/_astro/src/game/action-catalog.ts:327-332`).
- No lab-wait or result-day state: the player cannot see that a result is pending or when it will arrive.
- No freshness decay visualization; the nitrogen planner shows a static soil-N reading, not a credit that shrinks with age (`src/_astro/src/components/game/crop-desk.tsx:1281-1301`).
- No stacking check tied to a credit claim: `programPlan` only warns when two program *records* share a field id (`src/_astro/src/game/program-plan.ts:168-185`).
- No verification UI: `verify_ecosystem_credits` has no field metadata or guided entry, so a rejection reason cannot be surfaced.
- No payment receipt converting units to dollars; `settle_ecosystem_credits` opens a bare form (`src/_astro/src/game/action-fields.ts:933-936`).
- An unset rate or void nitrate would simply be absent from the nitrogen planner, not labelled "no usable test" (`src/_astro/src/game/input-plan.ts:527-656`; `src/_astro/src/game/program-plan.ts:258-307`).
- No permanence/clawback preview and no three-year timeline in the UI.

## Proposed UX

Reuse the **Programs desk** as host, add a **Water quality** section in an Ecosystem hub (no new desk), reuse the **soil-test action** through the shared **action dialog**, the **crop desk's Nitrogen planner** as the "Your nitrogen balance" summary, the **ChoreWizard** for enrollment/verification, the **plan queue** for "sample → wait → file → verify", and the **AI cockpit** for traces.

- **Water-quality card:** practice badge (`nutrient management`), eligible crops, measurement badge "soil test", unit `lb-N-reduced / acre-year`, published rate, three-year term, per-acre fee, my acres and my credits. Unset values use `NotPublished` (`src/_astro/src/components/common/game-ui.tsx:213`).
- **"Your nitrogen balance" summary:** reuse the existing Nitrogen planner rows (`src/_astro/src/components/game/crop-desk.tsx:1256-1371`) and add one line tying the same soil-N reading to the credit — "same nitrogen, counted once".
- **Soil-test order form:** field picker + composite-count stepper (1–15, default from the lab minimum) with cost per composite, total cost and a read-only "result by" business-day line. No nitrate input anywhere.
- **Freshness chip:** fresh / aging / stale with the sample date, result day and a text equivalent ("fresh, sampled 12 days ago"); bar plus text, never colour alone. Link to the soil-test panel to re-order.
- **Enrollment wizard:** eligible-field picker, acres, fee total, term choice (three years or a short-term option) and a stacking result; the final block repeats acres, fee total, term, expected `lb-N-reduced` with the "depends on measured soil nitrate and freshness" caveat, stacking result and clawback rule, with credit labelled "estimate until verified".
- **Verify:** button carries the readiness line — "soil test missing — order one" — beside it; never a grey state. A void test reads "no usable test", not 0, with the 28-day and rain rules.
- **Receipt:** `lb-N-reduced` × published rate, gross dollars, registry fee, net and "counted in NAV: yes/no", announced as a live region (`src/_astro/src/components/game/action-dialog.tsx:984-1012`).
- **Timeline:** year-by-year text list with years remaining; exit preview shows clawback as read-only amber text before confirmation.
- **AI cockpit:** a credit trace showing the model ordering a test, waiting for the result day, filing evidence and verifying — or reading a rejection rather than retrying (`src/_astro/src/game/decision-trace.ts:175-248`).

## Data and server needs

- Project program catalog rows: practice, eligible crops, term options, per-acre fee, rate per `lb-N-reduced`, and unit.
- Project soil-test order inputs: composite bounds/default, cost per composite and a business-day result date; project the measured nitrate with an error band and a freshness state with expiry.
- Project the sampling-condition rules (28-day fertilizer/manure window, heavy-rain void) so the UI can state them before ordering and explain a void after.
- Project the credit in `lb-N-reduced` separately from dollars; never pre-convert into a single settled amount.
- Project stacking conflicts with the conflicting contract/program label and a once-only settlement record.
- Project clawback amount, term and years remaining as read-only values.
- Redaction/privacy: field/program ids are farm assets, not personal data; keep raw ids in disclosures and out of cockpit labels.

## Accessibility

- Units always labelled: `lb-N-reduced`, acres, dollars; tabular figures. `formatValue` already marks estimate-keyed fields (`src/_astro/src/components/game/programs-desk.tsx:35-45`).
- Freshness shown as bar + text ("fresh, sampled 12 days ago"), never colour alone; the contract timeline is a text list with year labels.
- Wizard and soil-test panel keyboard-complete: field → composite count → order/enroll; Escape closes with a discard guard and focus return (`src/_astro/src/components/game/action-dialog.tsx:264-275`).
- At 360 px the freshness chip, unit lines and receipt stack with no horizontal overflow, chips and rows are 44 px, axe-clean on card/wizard/receipt; names match visible labels ("Order soil test", "Verify credits").
- Reduced motion removes progress animation but not status text (`src/_astro/src/styles/global.css:216`).

## Player mental model and learnability

- **Prerequisites:** the student knows fertilizer supplies nitrogen, a soil test measures nitrate and a field is measured in acres.
- **Likely misconception:** a typed-in claim is evidence. The flow must show sampling, the lab wait and a measured result — no nitrate input field exists.
- **First success:** order a soil test, read the nitrate credit, enrol one field, verify and see `lb-N-reduced` converted to dollars.
- **Teaching order:** nutrient-management practice → soil test → credit unit → three-year term → stacking → payment.
- **Safe practice:** first test on a small field; the wizard shows the per-acre fee before confirmation.

## Usability risks

- **Sampling after fertilizer or heavy rain** — prevention: panel states the 28-day and rain rules before ordering; recovery: voided-nitrate message with resample guidance.
- **Using a stale test** — prevention: freshness bar + "stops mattering" day; recovery: order a new test from the chip.
- **Confusing pounds of N with dollars** — prevention: both units side by side on the receipt; recovery: receipt reconciles `lb-N-reduced × rate = net dollars`.
- **Stacking a carbon or biodiversity claim** — prevention: stacking check at enrollment; recovery: show the other contract so the player can choose.
- **Trust risk — a void or missing nitrate read as zero credit.** Prevention: "no usable test" via `NotPublished`; recovery: panel offers resampling with the rules.
- **Disabled option with invisible reason.** Prevention: readiness line names the exact missing item beside Verify; recovery: chip links to the soil-test panel.

## Emotional experience and pacing

- **Before:** curiosity about the "nitrogen balance" idea.
- **During:** patience while the lab runs, then clarity when the credit appears.
- **After:** satisfaction that stewardship paid; honesty when a test is void.
- **Peak and ending:** the receipt in both units and dollars is the peak; the year-by-year timeline is the ending.
- **Feeling to remove:** spreadsheet confusion between pounds and dollars.

## Juice and feedback moments

- **Soil-test result** (level 2): analyte rows fill with values and bands and the credit chip appears with its age; reduced motion: instant values; sound: none.
- **Credits verified** (level 3): credit counts into the receipt and converts to dollars in one line; reduced motion: final values; sound: soft chime, opt-in.
- **Freshness decay** (level 1): chip slides from fresh to stale with a text status; reduced motion: text only; sound: none.

## Open questions

- Is `lb-N-reduced` teachable on one screen, or does it need a worked example beside dollars?
- Should the 28-day sampling rule be a hard block or a warning with a reason?
- How much freshness decay is fair before a student feels punished for timing?

## Acceptance criteria

- [ ] A student can enrol a field and see practice, unit, term and fee without JSON or a tool name.
- [ ] The soil-test evidence is real, dated and freshness-weighted; credits display in `lb-N-reduced` and convert to dollars on the receipt.
- [ ] The three-year term and early-exit clawback are explained before enrollment; a stacking conflict is blocked and explained.
- [ ] Payment posts once per acre-year and the NAV change is visible.
- [ ] A stale or invalid test is shown as such with a next action; contract/evidence/payments survive the year boundary.
- [ ] No tool name, JSON or field id appears on the card, wizard or receipt; every number carries its unit.
- [ ] The wizard previews acres, fee total, term, expected credit with caveat, stacking result and clawback before confirm.
- [ ] Ordering a test and verifying credits each end in a receipt stage with a next step, and the NAV delta is announced.
- [ ] There is no nitrate input field; the freshness chip's bar has a text equivalent and a void test reads "no usable test", not zero.
- [ ] At 360 px there is no overflow, targets are 44 px, axe is clean, and a test names the 28-day sampling rule path.

## Core dependencies (out of scope)

- Credit rate per unit, measurement uncertainty, freshness weighting, evidence resolution, clawback percentages, NAV valuation and multi-year accounting are engine-owned.
- Soil-test turnaround randomness, composite counts and sampling-condition rules come from the precision-agronomy systems; the UI reports them.
- The catalog's exact practice, crop and term definitions are content; the UI reads them and never hard-codes a program.
- A guided soil-test order and verification contract — `settle_ecosystem_credits` exposes only `field_id`/`recordId` (`src/_astro/src/game/action-fields.ts:933-936`) and `verify_ecosystem_credits` has no frontend entry.
