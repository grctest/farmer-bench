# Prevented planting indemnity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/69-prevented-planting-indemnity-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `enroll_insurance`, `claim_prevented_planting`, `file_acreage_report` and `get_insurance_status` exist, but there is no coverage summary, APH history chart, premium split, planting-window strip or claim card, and insurance tools cannot be previewed.

## What the prompt asks for

- A Crop Insurance card and a Planting Window panel during spring.
- A coverage summary: guarantee per acre with the breakdown "APH 168 bu/ac x 75% coverage x $4.80 projected price".
- An APH history chart with ten years of yields, the years used highlighted and short-history backfill explained.
- A premium split: a stacked bar with farmer-paid premium and subsidy in dollars.
- A planting-window strip: final plant date, notice deadline and acreage-report deadline.
- A prevented-planting claim card: status, filed day, acres, cause, document checklist and estimated indemnity.
- Warnings before deadlines, duplicate-event handling, and a single indemnity that reconciles to the guarantee.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See coverage and guarantee | no | no | no | `get_insurance_status` read tool; output is inbox text |
| APH history and premium split | no | no | no | Engine data only (`src/farmbench/engine/insurance-engine.ts`); no projection |
| Planting window and deadlines | partial | partial | no | Deadlines flat list (`journal-panel.tsx:261`); no window strip |
| Report prevented planting | partial | partial | no | `claim_prevented_planting` via "More tools"; generic form |
| File acreage report | partial | partial | no | `file_acreage_report`; generic form |
| Indemnity preview | no | no | no | Insurance is not in `DRY_RUN_DOMAINS` (`registry.ts:218`); Preview fails |
| Claim status and journal | partial | partial | partial | `TurnResultView` envelope (`protocol.ts:681`); Night posting not itemized |

## Gaps

- `action-catalog.ts` has no crop-insurance verb; the tools are hidden in "More tools".
- `TurnContext` (`protocol.ts:647`) has no policy, APH basis, guarantee, premium split, deadline or claim fields.
- The Preview button is shown but cannot work for insurance-domain tools; a student gets a technical failure message.
- No planting-window strip ties the final plant date to the notice and acreage-report deadlines.
- Dedupe and late-filing outcomes are only visible as codes after submission.

## Proposed UX

- **Crop Insurance card** with policy status, coverage level and the guarantee per acre.
- **Coverage summary**: a big per-acre number and the formula underneath with each input labelled and linked to a tooltip.
- **APH history chart**: ten bars with the years in the average highlighted, a table toggle and a note when short history was backfilled.
- **Premium split**: a stacked bar with farmer-paid and subsidy dollar values and a one-line explanation.
- **Planting Window strip** during spring: final plant date, notice deadline and acreage-report deadline, each with a countdown and a status icon.
- **PP claim card**: status, filed day, acres, cause, document checklist, estimated indemnity and a File report button when acreage is missing.
- **Duplicate card**: "This event already has a claim" with a link to the existing one.
- **Primary flow**: blocked planting -> window panel -> check policy -> file notice -> file acreage report -> preview -> confirm -> Night indemnity receipt.

## Data and server needs

- Add `CropPolicyView`: `policyId`, `cropId`, `coverageLevel`, `aphBuPerAc`, `projectedPriceCentsPerBu`, `guaranteeCentsPerAcre`, `farmerPremiumCents`, `subsidyCents`, `salesClosingDay`, `finalPlantingDay`, `acreageReportDay`.
- Add `AphHistoryView`: `years` (year, yield, usedInAverage) and `backfilledYears`.
- Add `PpClaimView`: `claimId`, `eventId`, `status`, `filedDay`, `acres`, `cause`, `documents`, `estimatedIndemnityCents`.
- Return PP claim `PreviewResult.details` with the estimated indemnity and any reduction; enable dry-run for the claim tool or compute the preview from a read-only policy projection.
- Annotate `acceptsDryRun` in the ActionDialog so the Preview button is hidden/explained for insurance.
- Project `get_insurance_status` into `TurnContext`; writes stay on the turn route.

## Accessibility

- The APH chart has a table alternative and a text summary.
- Numbers are labelled with units ("bu/ac", "$/bu") and use tabular figures.
- Deadlines use both dates and countdowns.
- Forms have persistent labels and inline errors; the keyboard path is Insurance card -> policy -> claim -> confirm.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] APH history, coverage level and price basis are shown together and explained.
- [ ] The premium split between farmer and subsidy is visible.
- [ ] Notice and acreage-report deadlines are visible before they pass.
- [ ] A second notice for the same event shows the existing claim and pays nothing.
- [ ] A late or incomplete claim is explained with the next action.

## Core dependencies (out of scope)

- APH averaging, backfill for short histories, coverage levels, premium rates and subsidy shares are engine calibration.
- The multi-day event and its loss determination come from the event system.
- Dedupe keys and Night settlement are engine rules.
- Acreage report requirements are compliance rules.
