# Prevented planting indemnity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/69-prevented-planting-indemnity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already owns the whole story (`claim_prevented_planting`, APH basis, the prevented-planting factor, dedupe and Night settlement) and a Guided claim wizard exists, but the player never sees the guarantee formula, APH history, premium split, planting-window strip or a claim card, and the wizard's cause list has no prevented-planting cause at all.

## What the prompt asks for

- A Crop Insurance card and a spring Planting Window panel, plus a Prevented Planting claim card when weather blocks planting.
- A coverage summary: guarantee per acre as a big number with the breakdown "APH 168 bu/ac x 75% coverage x $4.80 projected price".
- An APH history chart: ten years of yields, the years in the average highlighted, short-history backfill explained.
- A premium split: stacked bar of farmer-paid premium versus subsidy, in dollars.
- A planting-window strip with final plant date, notice deadline and acreage-report deadline.
- A claim card: status, filed day, acres, cause, document checklist, estimated indemnity.
- Feedback: journal lines for filing and posting, deadline warnings, a duplicate-event refusal, and one indemnity reconciled to the guarantee.
- An empty state that explains what insurance protects before the player enrolls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crop Insurance card and Planting Window panel | no | no | no | No insurance desk exists; money maps to `FinanceDesk` only (`office-dialog.tsx:199-208`) |
| Coverage summary with the guarantee formula | no | partial | no | Policy drawer shows Coverage / Premium / Deductible / APH (`finance-desk.tsx:389-460`); no APH x coverage x price line |
| APH history chart and backfill note | no | no | no | Only one APH number (`integrity-desk.tsx:424-484`, `integrity-plan.ts:232-256`) |
| Premium split, farmer versus subsidy | no | no | no | `subsidyPct` and producer premium exist in the engine (`insurance-engine.ts:209,506`) but are not projected |
| Planting-window strip with both deadlines | partial | partial | no | Deadlines appear as a flat Obligations list (`finance-desk.tsx:1020-1045`) and alerts (`observe-alerts.ts:659-673`) |
| Report prevented planting with a cause | partial | partial | no | `pp-claim` catalog entry (`action-catalog.ts:916-920`); wizard causes omit prevented planting (`insurance-plan.ts:47-56`) |
| File the acreage report / document checklist | partial | partial | no | `file_acreage_report` tool (`finance.ts:1810`); no checklist in the claim flow |
| Indemnity preview with its basis | partial | no | no | Plan lines summarize policy fields (`insurance-plan.ts:171-221`); note says "The engine prices any indemnity" (`insurance-claim-wizard.tsx:98`) |
| Claim status, dedupe and single posting | partial | partial | partial | Records and journal envelope only; dedupe surfaces as a refusal after submit (`insurance.ts:843-889`) |
| Insurance job view for the cockpit | no | no | no | `AIScreen.tsx` is a log/timeline stream with no domain view |

Legend: yes = the flow exists end to end; partial = the data or a control exists but the flow is generic or incomplete; no = nothing surfaces it.

## Gaps

- Guided Farm has no insurance surface at all: the money desk is a portfolio ledger, not a policy card (`finance-desk.tsx:203-512`).
- `claimCauses` lists hail, frost, drought, flood, disease, fire, wind and other, so a prevented-planting claim is filed as a generic loss (`insurance-plan.ts:47-56`).
- The final plant date is calibrated (`calibrated-finance.ts:145,158,171`) and the notice is a compliance item (`compliance-system.ts:74-80`), but no UI reads either.
- APH history is available to the engine (`aphYieldFromHistory`, `insurance-engine.ts:436`; `aphHistoryYears`, `insurance-engine.ts:246`) yet the player sees a single number in a table.
- The premium split is unprojected: `subsidyPct` (`insurance-engine.ts:209`) never reaches a component, so the policy drawer shows gross premium only.
- The acreage report is a separate tool with no link from the claim wizard; the wizard collects only policy, cause, acres and a free-text note (`insurance-claim-wizard.tsx:28-35,148-195`).
- Dedupe and cumulative-acre rules are enforced in the handler (`insurance.ts:843-889`) but the UI cannot show an existing claim before the attempt.
- The indemnity line is a best-effort field match with " · estimate" appended (`insurance-plan.ts:138-152,208-221`), not a reconciliation of guarantee, acres, factor and reduction.
- The empty state stops at "No insurance policy is on file" (`insurance-claim-wizard.tsx:118-121`) with no next action, and the wizard is only reachable from the finance desk's "Guided claim" toggle (`finance-desk.tsx:503-511`).
- Insurance is absent from `DRY_RUN_DOMAINS` (`registry.ts:218-230`), so the Review step can never be an engine preview; it is a client-side estimate.
- No insurance hint, suggestion or tutorial objective exists (`hints.ts`, `suggestions.ts:260-270`, `tutorial.ts:72-105`), so nothing teaches when to buy or claim.

## Proposed UX

- **Crop Insurance card** on the money desk: policy status chip, the guarantee per acre as the headline, the next deadline with a countdown, and a single primary verb ("Review policy" or "Report prevented planting"). One card, not a new desk.
- **Coverage summary**: `APH 168 bu/ac x 75% coverage x $4.80/bu = $604.80/ac guarantee`; each factor is a labelled row with its unit and a "where this comes from" tooltip; the total is the only large number.
- **APH history**: ten thin bars, the years used in the average in filled ink and the rest in a hatch, a caption "6 years averaged; 4 backfilled at the county yield", and a table toggle for screen readers.
- **Premium split**: one stacked bar, farmer-paid in the accent and subsidy in muted, both with dollar labels, plus "You pay $4,200 of a $7,000 premium; the program covers $2,800".
- **Planting Window strip** in spring: three markers (final plant date, notice deadline, acreage report deadline) on one line with day numbers, countdowns and an amber state when the window is blocked by wet, cold or date. It sits above the field list, not inside a dialog.
- **PP claim card**: status timeline (Filed -> Documents -> Under review -> Paid or Denied), filed day, acres, cause, a document checklist (notice, acreage report, evidence), and the indemnity estimate labelled as such with the basis underneath.
- **Duplicate card**: when an event already has a claim, the wizard replaces "file" with the existing claim's summary and a "View claim" button before the player can submit.
- **Settlement receipt** on the Night the indemnity posts: acres x guarantee per acre x PP factor - reductions = indemnity, then premium paid for the year, so the player can compare.
- **Primary flow**: blocked planting -> window strip -> policy summary -> report PP (field, acres, cause prefilled) -> document checklist -> review with basis -> confirm -> Night receipt.
- **Manual**: the same policy record opens as a compact read-only header (APH, coverage, price, premium, subsidy, deadlines) above the schema form; no wizard, no card stack.
- **AI cockpit**: an insurance job view listing the model's notice day, documents filed, acres, and the settled indemnity as static rows labelled `AI`, never as a celebration.

## Data and server needs

- Add `CropPolicyView` to `TurnContext`: `policyId`, `cropId`, `coverageLevel`, `aphBuPerAc`, `aphHistoryYears`, `projectedPriceCentsPerBu`, `guaranteeCentsPerAcre`, `farmerPremiumCents`, `subsidyCents`, `salesClosingDay`, `finalPlantingDay`, `acreageReportDay`, `status`, `claimStatus`.
- Add `AphHistoryView` (`year`, `yieldBuPerAc`, `usedInAverage`, `source: farm|backfill`) derived from `aphYieldFromHistory` (`insurance-engine.ts:436`) rather than recomputed in React.
- Add `PreventedPlantingView`: `eventId`, `eventName`, `blockedAcres`, `finalPlantingDay`, `noticeDeadlineDay`, `claimedAcres`, `dedupeKey`, `claimStatus`, `estimatedIndemnityCents`, `factor`, `documents: {id,label,complete}[]`, `reductions: {label,cents}[]`.
- Type `DeskViews.finance`, `lender` and `insurance` in `protocol.ts:931-962` instead of `unknown`, and project them in `buildDesks` (`observation.ts:610-653`) where `lender` is already forwarded.
- Enable dry-run for the insurance domain or hide the Preview button with a reason (`toolAcceptsDryRun`, `registry.ts:233-236`); a read-only `get_insurance_status` projection is the cheaper path.
- Keep writes on the turn route (`sessions/tools.ts:37`) and let Night settlement remain the only place the indemnity posts; the UI shows the receipt, never computes the payout.

## Accessibility

- The APH chart needs a table alternative and a one-sentence summary; bars alone are not an encoding.
- Every number carries a unit (`bu/ac`, `$/bu`, `$/ac`, `$`) and tabular figures, and the guarantee formula is text, not an image.
- Deadlines show both a day number and a countdown, and never rely on amber alone: each has an icon and a word ("blocked: wet", "due in 4 days").
- The document checklist is a real list with checkboxes and status text, not a colored dot.
- Keyboard path: Insurance card -> policy -> claim -> documents -> review -> confirm; `ActionDialog` already traps focus (`useFocusTrap`) and must return it to the card on close.
- Reduced motion: the window strip changes state instantly and the posted indemnity appears at its final value; sound is opt-in and never carries meaning.

## Player mental model and learnability

- **Prerequisites:** the student knows a planting window can close and that a yield history is a record of past harvests.
- **Likely misconception:** a yield typed in by the player can raise the payout. The guarantee comes from APH history and the projected price, so the claim card shows the basis and states in words that a player-entered number is not used.
- **First success:** read the guarantee formula, file a prevented-planting notice, complete the acreage report, and see one indemnity post at Night.
- **Teaching order:** read APH and coverage -> notice the window and its deadlines -> file the notice -> file the acreage report -> preview the indemnity basis -> compare with the premium.
- **Safe practice:** the first policy has one coverage level and a tutorial claim with a wide deadline, so the mechanics are learned before the season is at risk.

## Usability risks

- **Missing the notice or acreage-report deadline** - prevention: the window strip shows both dates and countdowns beside the blocked fields; recovery: after a miss the claim card says why it cannot pay and offers next year's policy options.
- **Filing a second notice for the same event** - prevention: the claim card marks the existing claim before the form opens; recovery: the duplicate refusal links to it and pays nothing.
- **Expecting a full-coverage payout** - prevention: the preview shows the PP factor and each reduction; recovery: the settlement receipt itemizes guarantee x acres x factor - reductions.
- **Trust risk - reading the estimate as the settled indemnity** - prevention: the estimate is labelled "estimate" and the Night receipt "settled", both showing acres, guarantee per acre and reductions; recovery: the receipt reconciles to the journal line.
- **Believing insurance is a jackpot for not planting** - prevention: copy frames the payment as protection against a lost season and shows what was not covered; recovery: the season recap compares insured and uninsured outcomes.

## Emotional experience and pacing

- **Before:** frustration at a stolen planting window; the strip names the reason so the loss feels like weather, not arbitrariness.
- **During:** careful paperwork under a deadline; the claim card stays calm and the only urgency is the deadline chip.
- **After:** relief that the season is not a total loss, then sober realism about what insurance did not cover.
- **Peak and ending:** the indemnity preview is the peak; the posted indemnity beside the premium paid is the ending. Remove the feeling that the payout was arbitrary.

## Juice and feedback moments

- **Planting window blocked** (level 1): the strip turns amber with the reason (wet, cold, past final date) and the notice deadline; reduced motion: same; sound: none.
- **APH history** (level 1): the ten-year bars highlight the years used in the average; reduced motion: same; sound: none.
- **Indemnity posted** (level 3): the single payout posts, the claim status closes, and the receipt lines settle; reduced motion: final amount; sound: document stamp, opt-in.
- **Duplicate notice refused** (level 1): the existing claim is shown beside the new attempt; reduced motion: same; sound: none.
- **Manual policy header** (level 1): read-only basis fields sit above the form and update with the selected policy; reduced motion: same; sound: none.
- **AI insurance job view** (level 0-1): static rows for notice timing, documents and settlement, labelled `AI`; reduced motion: same; sound: none.

## Open questions

- Should short APH histories be backfilled visibly, or is that too much insurance jargon for a first policy?
- Is a prevented-planting event common enough to teach before a student gives up on the season?
- How should the game make "reward for not planting" feel like protection rather than a jackpot?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see their coverage basis and file a prevented-planting claim without JSON or tool names.
- [ ] APH history, coverage level and price basis are shown together and explained.
- [ ] The premium split between farmer and subsidy is visible.
- [ ] The notice and acreage-report deadlines are visible before they pass.
- [ ] A yield typed in by the player cannot inflate the guarantee.
- [ ] A second notice for the same event shows the existing claim and pays nothing.
- [ ] The indemnity posts once and is inspectable in the journal/inbox.
- [ ] A late or incomplete claim is explained with the next action.

## Core dependencies (out of scope)

- APH averaging, backfill for short histories, coverage levels, premium rates and subsidy shares are engine calibration.
- The multi-day event and its loss determination come from the event system.
- Dedupe keys and Night settlement are engine rules.
- Acreage report requirements are compliance rules.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Guided Farm has no insurance surface at all: the money desk is a portfolio ledger, not a policy card (`finance-desk.tsx:203-512`).
  - `claimCauses` lists hail, frost, drought, flood, disease, fire, wind and other, so a prevented-planting claim is filed as a generic loss (`insurance-plan.ts:47-56`).
  - The final plant date is calibrated (`calibrated-finance.ts:145,158,171`) and the notice is a compliance item (`compliance-system.ts:74-80`), but no UI reads either.
  - APH history is available to the engine (`aphYieldFromHistory`, `insurance-engine.ts:436`; `aphHistoryYears`, `insurance-engine.ts:246`) yet the player sees a single number in a table.
  - The premium split is unprojected: `subsidyPct` (`insurance-engine.ts:209`) never reaches a component, so the policy drawer shows gross premium only.
  - The acreage report is a separate tool with no link from the claim wizard; the wizard collects only policy, cause, acres and a free-text note (`insurance-claim-wizard.tsx:28-35,148-195`).
  - Dedupe and cumulative-acre rules are enforced in the handler (`insurance.ts:843-889`) but the UI cannot show an existing claim before the attempt.
  - The indemnity line is a best-effort field match with " · estimate" appended (`insurance-plan.ts:138-152,208-221`), not a reconciliation of guarantee, acres, factor and reduction.
  - The empty state stops at "No insurance policy is on file" (`insurance-claim-wizard.tsx:118-121`) with no next action, and the wizard is only reachable from the finance desk's "Guided claim" toggle (`finance-desk.tsx:503-511`).
  - Insurance is absent from `DRY_RUN_DOMAINS` (`registry.ts:218-230`), so the Review step can never be an engine preview; it is a client-side estimate.
  - No insurance hint, suggestion or tutorial objective exists (`hints.ts`, `suggestions.ts:260-270`, `tutorial.ts:72-105`), so nothing teaches when to buy or claim.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
