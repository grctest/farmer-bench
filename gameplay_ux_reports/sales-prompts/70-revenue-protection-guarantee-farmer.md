# Revenue protection guarantee - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/70-revenue-protection-guarantee-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `enroll_insurance` and `get_insurance_status` already carry the guarantee basis (APH, coverage level, projected and harvest price, subsidy), and the finance desk renders a policy table with APH and an estimated indemnity, but there is no guarantee meter, no price pair, no coverage ladder and no year-end settlement receipt, so the formula stays a mystery.

## What the prompt asks for

- A Revenue Protection card, a Season Monitor with the two price lines, and a Harvest Settlement screen at year end.
- A guarantee meter: the big number with its formula underneath and a "what changed" note when a price moves.
- A price pair: projected price at enrollment and harvest price at season close, as two chart lines with latest values and the guarantee impact.
- A premium panel: coverage-level table with guarantee, farmer premium, subsidy and total, sorted by risk.
- A claim card with a deadline countdown, documents, status and an indemnity preview.
- A settlement receipt: guarantee, actual revenue, shortfall, indemnity and a line on what drove the outcome (price, yield or both).
- Warnings for the sales-closing day, harvest-price moves and the claim deadline; dedupe and timeliness enforced visibly.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Revenue Protection card and season monitor | no | no | no | No insurance desk; money maps to `FinanceDesk` (`office-dialog.tsx:199-208`) |
| Guarantee meter with formula | no | partial | no | Policy drawer lists Coverage / Premium / Deductible / APH (`finance-desk.tsx:389-460`); no APH x coverage x price |
| Price pair, projected versus harvest | no | partial | no | Market prices and futures curve exist (`market-desk.tsx:269-433`); not tied to a guarantee |
| Coverage ladder with premium and subsidy | no | no | no | Enrollment form only; `enroll_insurance` validates 65/75/80/85 (`insurance.ts:181-330`) |
| Claim card with deadline and documents | partial | partial | no | Claim wizard (`insurance-claim-wizard.tsx:28-35`) and deadline warnings (`insurance-plan.ts:187-195`) |
| Year-end settlement receipt | partial | partial | no | Indemnity estimate in the policy drawer (`finance-desk.tsx:444-451`); no guarantee-versus-revenue receipt |
| Duplicate or late claim explained | partial | partial | partial | Refusal codes in the envelope; no card marking an existing claim |
| AI guarantee job view | no | no | no | `AIScreen.tsx` streams logs and a timeline only |

Legend: yes = the flow exists end to end; partial = the data or a control exists but the flow is generic or incomplete; no = nothing surfaces it.

## Gaps

- The guarantee formula is never assembled: `insuranceGuaranteeCentsPerAcre` exists in the engine (`insurance-engine.ts:365-370`) as `aph x coverageLevel x projectedPrice`, but the UI shows three unrelated fields.
- The harvest price is a first-class policy term (`insurance-engine.ts:217,401`) and drives the final indemnity, yet no screen shows it beside the projected price.
- `get_insurance_status` already returns a `coverageBasis` block with `coverageLadder`, `guaranteeBuPerAcre`, `aph`, `aphSource`, `subsidyPct` and `premiumRateSource` (`observe.ts:1188-1290`), but none of it is projected into `TurnContext` or rendered.
- `aphHistory` is returned as an empty array from the status tool (`observe.ts` insurance status block), so the history chart has no source even though `aphYieldFromHistory` can derive it (`insurance-engine.ts:436`).
- There is no coverage comparison: the player enrolls through the generic schema form without seeing guarantee, premium and subsidy per level side by side.
- The sales-closing day is only a flat deadline row (`finance-desk.tsx:1020-1045`, `observe-alerts.ts:659-673`) and a compliance item, not a countdown on a policy card.
- The claim wizard is generic: no revenue-specific cause, no document checklist and no dedupe display (`insurance-plan.ts:47-56`).
- The indemnity estimate is a best-effort field match (`insurance-plan.ts:138-152,208-221`), not a reconciliation of guaranteed revenue, actual revenue and shortfall.
- Insurance is not dry-runnable (`registry.ts:218-230`), so the Review step cannot ask the engine for the guarantee or indemnity.
- No empty state teaches the sales-closing deadline before the first policy: the wizard only says "No insurance policy is on file" (`insurance-claim-wizard.tsx:118-121`).
- No hint, suggestion or tutorial objective mentions revenue protection (`hints.ts`, `suggestions.ts:260-270`, `tutorial.ts:72-105`).

## Proposed UX

- **Revenue Protection card** on the money desk: status, the guarantee as the headline, the sales-closing countdown as a chip, and one primary verb ("Compare coverage" before enrollment, "Monitor" after). One card; the detail unfolds beneath it.
- **Guarantee meter**: `$148,000` large, then `APH 184 bu/ac x 80% x $4.81/bu x 240 ac` in small labelled rows, and a "what changed" line ("Harvest price rose $0.22/bu -> guarantee +$6,600") when a term moves.
- **Price pair**: two lines (projected, harvest) with latest values in the legend and an annotated crossing when the harvest price passes the projected price; a table toggle and a one-line summary underneath.
- **Coverage ladder**: a real table (Level | Guarantee | Farmer premium | Subsidy | Total premium), sorted by risk, with the recommended row explained in a sentence below the table, not merely highlighted.
- **Enrollment flow**: compare -> choose level -> confirm with the guarantee and premium restated -> posted policy card. No silent defaults.
- **Season monitor**: the same guarantee meter with the two price lines and a per-move "guarantee impact" annotation; the claim deadline appears only when a loss is plausible.
- **Claim card**: deadline countdown, document checklist, status timeline, indemnity preview labelled estimate, and a duplicate marker when a policy-year claim exists.
- **Harvest settlement receipt**: guarantee, actual revenue, shortfall, indemnity, and one driver sentence ("price fell 8%, yield was 4 bu/ac short"). It reconciles to the journal line.
- **Empty state**: "No revenue protection yet. Sales close on day 15 - compare coverage levels before then."
- **Manual**: the policy record opens with a read-only engine header (APH source, coverage, two prices, premium split) above the schema form and the coverage ladder as a plain table.
- **AI cockpit**: a guarantee job view as static rows (level chosen, prices observed, deadline, claim, indemnity) labelled `AI`, with no celebration.

## Data and server needs

- Add `RevenuePolicyView` to `TurnContext`: `policyId`, `cropId`, `coverageLevelPct`, `insuredAcres`, `aph`, `aphSource`, `aphHistoryYears`, `guaranteeBuPerAcre`, `projectedPriceCentsPerBu`, `harvestPriceCentsPerBu`, `guaranteeCents`, `farmerPremiumCents`, `subsidyCents`, `salesClosingDay`, `premiumDueDay`, `claimStatus`, `claimDeadlineDay`.
- Project the existing `coverageBasis` block from `get_insurance_status` (`observe.ts:1188-1290`) instead of recomputing it in the client; fill `aphHistory` from `aphYieldFromHistory` (`insurance-engine.ts:436`).
- Add `CoverageLadderView[]` (level, guarantee per acre, farmer premium, subsidy, total) derived from `RMA_CROP_PROFILES` / `rmaInsurancePremiumCents` (`insurance-engine.ts:351-362`), exposed through a read tool rather than hard-coded in React.
- Add `HarvestSettlementView`: `guaranteeCents`, `actualRevenueCents`, `shortfallCents`, `indemnityCents`, `actualBuPerAcre`, `harvestPriceCents`, `driver: 'price'|'yield'|'both'`.
- Extend `FuturesCurveView` (`protocol.ts:975-984`) with a guarantee-impact field, or compute impact in a pure client module fed by the projected price and APH.
- Enable dry-run for the insurance domain or hide the Preview button with a reason (`toolAcceptsDryRun`, `registry.ts:233-236`); the guarantee preview is read-only, so a projection is enough.
- Type `DeskViews.finance` in `protocol.ts:931-962` instead of `unknown`, and keep all writes on the turn route (`sessions/tools.ts:37`).

## Accessibility

- The price chart needs a table view and a short text summary; the guarantee formula is text, not a drawing.
- The coverage ladder is a real table with `th` headers, a caption and a recommended row that is explained in prose.
- Currency and yield values use tabular figures with units (`$`, `$/bu`, `bu/ac`, `ac`).
- Deadlines are announced as both a date and days remaining, with an icon and text, never color alone.
- Keyboard path: Revenue card -> coverage table -> enroll -> review -> confirm; `ActionDialog` already traps focus and must restore it on close.
- Reduced motion: the guarantee meter updates instantly and the settlement receipt shows final values; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a yield history exists, that prices move, and that a guarantee is a promised floor.
- **Likely misconception:** the guarantee is fixed at enrollment. The harvest price can move it, so the meter must show the formula and a "what changed" note whenever a term moves.
- **First success:** compare three coverage levels, enroll in one, and watch the guarantee meter update as the projected price moves.
- **Teaching order:** compare coverage -> read the two prices -> enroll before the sales-closing day -> monitor -> read the year-end settlement.
- **Safe practice:** the first policy has one crop and three coverage levels with a plain-language explainer, and the sales-closing day is shown on day one.

## Usability risks

- **Choosing coverage without seeing the premium trade-off** - prevention: the ladder shows guarantee, farmer premium and subsidy per level, sorted by risk; recovery: the recommended row is explained, and the policy card repeats the split at renewal.
- **Missing the sales-closing day** - prevention: a countdown sits on the policy card and the season monitor; recovery: after it passes the card explains the next enrollment window and the enabling tool.
- **Filing a duplicate or late claim** - prevention: the claim card shows the deadline and marks an existing policy-year claim; recovery: the refusal links to the existing claim or the deadline.
- **Trust risk - believing a typed price or APH changes the guarantee** - prevention: the inputs are read-only and labelled from the engine (`aphSource`, `premiumRateSource`); recovery: the formula shows the actual engine inputs and says the player number was ignored.
- **Reading the indemnity estimate as settled** - prevention: "estimate" on the preview and "settled" on the Night receipt with the same line items; recovery: the receipt reconciles guarantee - actual revenue = shortfall -> indemnity.

## Emotional experience and pacing

- **Before:** prudence, with a little sticker shock at the premium; the ladder makes the trade-off honest.
- **During:** watchful tension as the two price lines move against the guarantee; each move is annotated, not dramatized.
- **After:** relief if the indemnity lands; honest acceptance if the year was good enough without it.
- **Peak and ending:** the harvest-price move that changes the guarantee is the peak; the settlement receipt comparing guarantee with actual revenue is the ending. Remove the feeling that the formula is a mystery.

## Juice and feedback moments

- **Guarantee meter** (level 1): the number and formula update with a short "what changed" note when a price moves; reduced motion: same; sound: none.
- **Price pair chart** (level 1): the projected and harvest lines plot with latest values; reduced motion: table equivalent shown; sound: none.
- **Enrollment posted** (level 2): the policy card appears with the premium and subsidy split; reduced motion: final card; sound: none.
- **Settlement receipt** (level 3): guarantee versus actual revenue resolves into an indemnity that counts up; reduced motion: final indemnity; sound: cash register, opt-in.
- **Duplicate or late refusal** (level 1): the existing claim or deadline is shown inline; reduced motion: same; sound: none.
- **AI guarantee job view** (level 0-1): static rows of level, prices, claim and indemnity labelled `AI`; reduced motion: same; sound: none.

## Open questions

- Do students grasp the harvest-price effect better as a line crossing or as a sentence?
- Should the coverage ladder recommend one row, or is that steering?
- Is revenue protection taught too early if it outshines simpler insurance?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can compare coverage, enroll and understand the guarantee without JSON or tool names.
- [ ] The guarantee formula is shown with the current inputs.
- [ ] Projected and harvest prices are both visible and their effect is explained.
- [ ] The premium and subsidy are shown separately.
- [ ] A price or APH typed in by the player has no effect on the guarantee.
- [ ] A duplicate or late claim pays nothing and shows the existing claim or deadline.
- [ ] The year-end indemnity posts once and is visible in the journal/inbox.

## Core dependencies (out of scope)

- RMA crop profiles, premium rates, subsidy shares, price discovery and indemnity math are engine calibration.
- Night posting and policy year scoping are finance-system rules.
- Timeliness rules and claim keys are engine rules.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The guarantee formula is never assembled: `insuranceGuaranteeCentsPerAcre` exists in the engine (`insurance-engine.ts:365-370`) as `aph x coverageLevel x projectedPrice`, but the UI shows three unrelated fields.
  - The harvest price is a first-class policy term (`insurance-engine.ts:217,401`) and drives the final indemnity, yet no screen shows it beside the projected price.
  - `get_insurance_status` already returns a `coverageBasis` block with `coverageLadder`, `guaranteeBuPerAcre`, `aph`, `aphSource`, `subsidyPct` and `premiumRateSource` (`observe.ts:1188-1290`), but none of it is projected into `TurnContext` or rendered.
  - `aphHistory` is returned as an empty array from the status tool (`observe.ts` insurance status block), so the history chart has no source even though `aphYieldFromHistory` can derive it (`insurance-engine.ts:436`).
  - There is no coverage comparison: the player enrolls through the generic schema form without seeing guarantee, premium and subsidy per level side by side.
  - The sales-closing day is only a flat deadline row (`finance-desk.tsx:1020-1045`, `observe-alerts.ts:659-673`) and a compliance item, not a countdown on a policy card.
  - The claim wizard is generic: no revenue-specific cause, no document checklist and no dedupe display (`insurance-plan.ts:47-56`).
  - The indemnity estimate is a best-effort field match (`insurance-plan.ts:138-152,208-221`), not a reconciliation of guaranteed revenue, actual revenue and shortfall.
  - Insurance is not dry-runnable (`registry.ts:218-230`), so the Review step cannot ask the engine for the guarantee or indemnity.
  - No empty state teaches the sales-closing deadline before the first policy: the wizard only says "No insurance policy is on file" (`insurance-claim-wizard.tsx:118-121`).
  - No hint, suggestion or tutorial objective mentions revenue protection (`hints.ts`, `suggestions.ts:260-270`, `tutorial.ts:72-105`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
