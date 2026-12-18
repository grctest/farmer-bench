# Revenue protection guarantee - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/70-revenue-protection-guarantee-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine builds a revenue-protection policy from the farm's own APH history, a coverage level, a projected price and a calibrated subsidy, stores the harvest price for the year-end indemnity, scopes the policy to a crop year and dedupes the settlement (`src/farmbench/engine/insurance-engine.ts:190-234`, `:352-410`), and the dashboard offers the enroll action plus a policy table and drawer with APH and indemnity; but the guarantee is never shown as a formula, the two prices are not shown together, the coverage ladder is not compared, the premium is not split from the subsidy, and the settlement has no receipt.

## What the prompt asks for

- The guarantee formula made tangible: APH x coverage x price basis, updated as prices move.
- The two prices that matter, projected at enrollment and harvest at season close, with the difference explained.
- The premium made honest: what the farmer pays, what is subsidized, and what each coverage level changes.
- Timeliness and dedupe enforced: a claim deadline and exactly one indemnity per policy year.
- A year-end settlement moment: guarantee versus actual revenue, and the indemnity if any.
- Guided Farm: a Revenue Protection card, a Season Monitor with two price lines and a Harvest Settlement screen.
- Manual: Money & Risk > Insurance > Revenue policy with the coverage ladder.
- AI cockpit: a guarantee job view with price basis, APH input, claim deadline and final indemnity.
- A policy builder with a coverage-level radio table (guarantee, premium and subsidy per row, recommended row explained), a crop and acres picker, and a claim-date picker bounded by the deadline.
- A guarantee meter with the formula underneath and a "what changed" note, and a premium panel sorted by risk.
- A claim card with deadline countdown, documents, status and an indemnity preview.
- A settlement receipt with guarantee, actual revenue, shortfall, indemnity and what drove the outcome.
- Warnings for sales-closing day, a harvest-price move and the claim deadline; the deal visible before commitment.
- Accessibility: price chart with table view, a real comparison table, tabular figures with units, dates plus days remaining, 360 px fallbacks and an axe-clean policy card and settlement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Revenue Protection card / entry point | partial | partial | no | The enroll action exists (`src/_astro/src/game/action-catalog.ts:1360-1366`) and the Finance desk lists policy records (`src/_astro/src/components/game/finance-desk.tsx:2018-2070`); there is no card or season monitor. |
| Guarantee formula shown | partial | partial | no | The policy stores `aph`, `coverageLevel` and `projectedPriceCents` (`src/farmbench/engine/insurance-engine.ts:190-195`) and the drawer prints APH (`src/_astro/src/components/game/finance-desk.tsx:1073-1075`); the guarantee is computed only in `insurance-engine.ts:352-360`. |
| Projected and harvest prices together | no | no | no | Both live on the policy (`src/farmbench/engine/insurance-engine.ts:195`, `:203`), but the market desk shows the live crop price and the forward curve with no insurance overlay (`src/_astro/src/components/game/market-desk.tsx`; `src/_astro/src/components/game/market-depth.tsx`). |
| Premium and subsidy separate | no | partial | no | `premiumCents` and `subsidyPct` are stored (`src/farmbench/engine/insurance-engine.ts:197`, `:504-512`); the policy table shows one premium column (`src/_astro/src/components/game/finance-desk.tsx:2072-2076`). |
| Coverage ladder comparison | no | partial | no | Levels 65/75/80/85 are refused only server-side (`src/farmbench/tools/registry/insurance.ts:305-318`) with per-acre premiums from the calibrated table (`src/farmbench/engine/insurance-engine.ts:320-350`); the form is a single coverage input with no options. |
| Acres bounded by insurable acres | no | partial | no | `insuredAcres` is a plain number input; the handler only rejects negatives (`src/farmbench/tools/registry/insurance.ts:320-326`) and over-reporting is a settlement-time finding. |
| Sales-closing countdown | partial | partial | no | The deadline is published (`src/farmbench/engine/observe-alerts.ts:706-712`) and lands in Obligations and the calendar, labelled "policy expiry" (`src/_astro/src/game/finance-plan.ts:712-717`); no countdown sits on a policy card. |
| Report a loss / claim deadline | no | partial | no | `report_crop_loss` is a raw tool (`src/farmbench/tools/registry/insurance.ts:415-687`) and is not in the catalog; the claim deadline is a deadline row only. |
| Dedupe and one indemnity | yes | yes | no | The policy carries `settledYear`/`settledCents` and the year-end path checks them (`src/farmbench/engine/insurance-engine.ts:213-216`, `:383-410`); the UI shows nothing. |
| Harvest settlement screen | no | no | no | The indemnity posts at year end; the drawer shows an indemnity row only if a record field carries one (`src/_astro/src/components/game/finance-desk.tsx:1076-1082`, `:2099-2119`), and the Integrity desk prints the same generic row (`src/_astro/src/components/game/integrity-desk.tsx:1543-1612`). |
| In-dialog receipt | partial | partial | no | The shared `ToolReceipt` prints settlement-shaped detail keys and a cash span when the result carries both sides (`src/_astro/src/components/game/action-dialog.tsx:984-1090`); there is no guarantee-versus-revenue receipt. |
| AI cockpit guarantee job view | no | no | partial | The decision trace groups the enroll call under its domain; no price basis, APH or indemnity summary. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- The guarantee is a hidden multiplication: `aph x coverageLevel x projectedPriceCents` (`src/farmbench/engine/insurance-engine.ts:352-360`) is never printed, and the drawer's APH row has no coverage or price beside it (`src/_astro/src/components/game/finance-desk.tsx:1073-1075`).
- The coverage input offers no ladder: the four allowed levels and their premiums are disclosed only by a refusal (`src/farmbench/tools/registry/insurance.ts:305-318`), so a student must guess a number between 0 and 1.
- The premium table exists in the engine (`src/farmbench/engine/insurance-engine.ts:320-350`) but not in the UI; the subsidy share is on the record yet past the fourteen-field projection cut (`src/_elysia/app/src/sessions/records.ts:167`, `:214-232`), so the "who pays" split is invisible.
- Sales-closing day is a deadline row labelled "policy expiry" (`src/_astro/src/game/finance-plan.ts:712-717`), which names the wrong event for both enrollment and the acreage report.
- The APH used may be the county profile rather than the farm's history when there are fewer than four harvests (`src/farmbench/engine/insurance-engine.ts:430-...`); nothing tells the player which basis was used.
- The two prices are never paired, so the harvest-price effect - the one thing that makes revenue protection different from a fixed forward - is invisible (`src/farmbench/engine/insurance-engine.ts:372-410`).
- Acres are unbounded in the form; over-reporting is only punished later as a fraud finding at settlement (`src/farmbench/tools/registry/insurance.ts:320-326`).
- No claim flow exists in the guided catalog: `report_crop_loss` and `appeal_insurance_denial` are raw tools (`src/farmbench/tools/registry/insurance.ts:415`, `:944`), so the adjuster hold, documents and appeal window have no surface.
- The year-end indemnity has no receipt: no guarantee-versus-revenue comparison, no attribution to price or yield, and no `no claim` explanation (`src/farmbench/engine/insurance-engine.ts:383-410`).
- The policy table cannot show coverage (the `insuredAcres` field is excluded by the coverage regex's acre exclusion, `src/_astro/src/game/finance-plan.ts:96-98`), so a row may read "not reported" for coverage while showing a premium.
- The policy's `harvestPriceCentsPerBu` and `aphHistoryYears` never reach the UI because of the projection cut (`src/_elysia/app/src/sessions/records.ts:167`, `:214-232`).
- The enroll action cannot be previewed: `insurance` is not in `DRY_RUN_DOMAINS`, so Review only says "This cannot be previewed; confirming acts right away." (`src/farmbench/tools/registry.ts:235-247`; `src/_astro/src/components/game/action-dialog.tsx:426-427`).
- The opportunity list now names a crop-policy opportunity (`src/farmbench/engine/profit-opportunities.ts:253-260`), but no card, suggestion or tutorial introduces revenue protection in the UI.

## Proposed UX

- **Revenue Protection card** in the Finance desk header: `Corn - 75% coverage - guarantee $710/ac - premium $128/ac - sales close day 74`, with `Compare levels`, `Open policy` and `Report a loss`. One card, no new desk.
- **Guarantee meter**: the big `$710.00/ac` with the formula `APH 205 bu/ac x 75% x $4.62/bu` as three labelled rows under it, and a `what changed` note (`harvest price moved $4.62 -> $4.75; the guarantee can rise at settlement`) after a price move.
- **Price pair** in the Season Monitor: two lines, `projected $4.62` and `harvest $4.75 (not published yet)`, with the latest values, the difference and one sentence on what each does. A missing harvest price reads `not published yet`, never `$0.00`.
- **Coverage ladder** as a real table inside the enroll flow: level, guarantee per acre, farmer premium, subsidy and total, sorted by risk, with the recommended row explained (`75% balances the premium against the coverage`) rather than highlighted.
- **Crop and acres step**: crop select, acres stepper defaulting to the plantable acres and capped at the insurable acres, and a line `acres above the insured area are a finding at settlement`.
- **Review**: the guarantee formula with current inputs, the premium and subsidy split, sales-closing day and countdown, and `cash $4,120 -> $3,992`; the guarantee is marked `provisional while the harvest price can move it`.
- **Receipt**: `Revenue protection enrolled - guarantee $71,000 - premium $1,280 - subsidy $1,280 - sales close day 74`, with `View policy` and `Done`.
- **Claim card**: deadline countdown, the documents checklist, status and an indemnity preview `shortfall 20 bu/ac x $4.75 x 100 ac = $9,500 (estimate)`, with the adjuster hold day named.
- **Settlement receipt** at year end: `guarantee $71,000 - actual revenue $61,500 - shortfall $9,500 - indemnity $9,500`, a line attributing it (`price fell; yield was on plan`), and a `no claim` variant explaining why the year did not pay.
- **Refusal cards** that keep the entered values: past sales-closing -> `See the next enrollment window`; duplicate claim -> `View the existing claim`; acres over -> the insurable acres shown beside the field.
- **Manual and AI cockpit**: the raw form keeps the exact coverage and acre fields with their bounds in the label, and the cockpit strip reads `revenue - corn - 75% - guarantee $710/ac - premium $128 - sales close day 74 - indemnity $9,500`.

## Data and server needs

- Project the full policy terms (APH and its basis, coverage, projected and harvest price, guarantee per acre, premium, subsidy, sales-closing and acreage-report days, claim fields, settled indemnity) into the insurance desk; they exist on the record (`src/farmbench/engine/insurance-engine.ts:190-234`).
- Publish the coverage-level table (level, guarantee, farmer premium, subsidy) from the RMA profiles and insurance rates (`src/farmbench/engine/insurance-engine.ts:279-350`).
- Expose the market's projected/harvest price source and the latest value with a `published` flag, so `not published yet` is data rather than a guess.
- Add `report_crop_loss` and `appeal_insurance_denial` to `src/_astro/src/game/action-catalog.ts` with curated fields and a policy picker, so the claim side is guided.
- Project the year-end settlement (guarantee, revenue, shortfall, indemnity, price/yield attribution, settled flag) into the Harvest Settlement view (`src/farmbench/engine/insurance-engine.ts:383-410`).
- Keep RMA profiles, premium rates, subsidy shares, price discovery and indemnity math engine-owned; the UI displays them.

## Accessibility

- The price chart has a table alternative and a one-line text summary; the two series are distinguished by label and dash pattern, not colour alone.
- Coverage levels are a table with headers; the recommended row carries a written reason below the row, not only a highlight.
- Currency and yield values use tabular figures with units (`$/bu`, `bu/ac`, `$/ac`).
- Deadlines read as both a date and days remaining (`day 74 - in 18 days`).
- Keyboard path: insurance card -> coverage table -> enroll -> confirm -> receipt.
- At 360 px the coverage table collapses to stacked rows per level with the recommended row first in reading order and the price chart falls back to its table; level rows and acre inputs keep 44 px targets.
- Reduced motion stops the guarantee-meter tween and the indemnity count-up at their final values.

## Player mental model and learnability

- **Prerequisites:** the student knows a yield history exists, that prices move, and that a guarantee is a promised floor.
- **Likely misconception:** the guarantee is fixed at enrollment. The harvest price can move the indemnity basis (`src/farmbench/engine/insurance-engine.ts:383-410`), so the meter must show the formula and a `what changed` note when a price moves.
- **First success:** compare three coverage levels, enroll in one, and watch the guarantee meter read its formula as the projected price changes.
- **Teaching order:** compare coverage, read the two prices, enroll before sales closing, monitor, then read the year-end settlement.
- **Safe practice:** the first policy has one crop, three levels and a plain-language explainer, and sales-closing day is shown early.

## Usability risks

- **Choosing coverage without the premium trade-off** - prevention: the ladder lists guarantee, farmer premium and subsidy per level and sorts by risk; recovery: the recommended row is explained in words.
- **Missing sales-closing day** - prevention: a countdown sits on the card and the season monitor; recovery: after it passes, the card explains the next window.
- **Filing a duplicate or late claim** - prevention: the claim card shows the deadline and marks an existing claim; recovery: the refusal links to the claim or the deadline.
- **Believing a typed price or APH changes the guarantee** - prevention: the inputs are read-only and labelled `from the market` / `from your harvest history`; recovery: the formula shows the engine inputs.
- **Trust risk: the guarantee read as locked at enrollment** - prevention: the meter shows `projected -> harvest -> guarantee` and the receipt attributes the outcome to price, yield or both; recovery: the settlement explains the final basis.
- **A missing harvest price shown as $0** - prevention: the row says `not published yet`; recovery: the note says the guarantee holds at the projected basis until the price is discovered.

## Emotional experience and pacing

- **Before:** prudence, with a little sticker shock at the premium.
- **During:** watchful tension as the two price lines move against the guarantee.
- **After:** relief if the indemnity lands; honest acceptance if the year was good enough without it.
- **Peak and ending:** the harvest-price move that changes the guarantee is the peak; the settlement receipt comparing guarantee with revenue is the ending. Remove the feeling that the formula is a mystery.

## Juice and feedback moments

- **Guarantee meter** (level 1): the number and formula update with a short `what changed` note when a price moves; reduced motion: same; sound: none.
- **Price pair** (level 1): the two lines plot with their latest values; reduced motion: the table equivalent; sound: none.
- **Enrollment posted** (level 2): the policy card appears with the premium and subsidy split; reduced motion: the final card; sound: none.
- **Settlement receipt** (level 3): guarantee versus revenue resolves into an indemnity that counts up to the settled value; reduced motion: the final indemnity; sound: cash register, opt-in.

## Open questions

- Do students grasp the harvest-price effect better as a line crossing or as one sentence with dollars?
- Should the ladder recommend a row, or is that steering a decision the lesson is about?
- Is revenue protection taught too early if it outshines the simpler policies?

## Acceptance criteria

- [ ] A student can compare coverage, enroll and understand the guarantee without JSON or tool names.
- [ ] The guarantee formula is shown with the current inputs and their sources.
- [ ] Projected and harvest prices are both visible, and a missing harvest price is `not published yet`.
- [ ] The premium and subsidy are shown separately.
- [ ] A typed price or APH has no effect on the guarantee.
- [ ] A duplicate or late claim pays nothing and shows the existing claim or the deadline.
- [ ] The year-end indemnity posts once and is visible in the journal/inbox and the settlement receipt.
- [ ] No raw tool name, JSON or policy id appears on the card or settlement; coverage levels are named by what they promise.
- [ ] Every number is bounded and unit-labelled: acres cap at the insurable acres, and guarantee, premium and subsidy carry $ with the formula shown.
- [ ] Current state sits beside the choice: the two prices and the current guarantee are visible while comparing levels.
- [ ] Enrollment and settlement each end in an in-dialog receipt, and a `no claim` year explains why.
- [ ] A 360 px render of the coverage table and settlement has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- RMA crop profiles, premium rates, subsidy shares, price discovery and indemnity math are engine calibration.
- Night posting and policy-year scoping are finance-system rules.
- Timeliness rules and claim keys are engine rules.
- Projected and harvest price discovery from the market is engine data; the UI only displays it.
