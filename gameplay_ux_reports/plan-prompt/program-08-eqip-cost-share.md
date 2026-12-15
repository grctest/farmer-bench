# EQIP cost-share - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-08-eqip-cost-share.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine can preapprove a field-and-practice pair, refuse work done before approval, split eligible cost at the published rate and post a lagged cost-share payment, but the dashboard has no three-step ribbon, no practice planner with a share split, no status tracker and no receipt that reconciles the promise with the payment.

## What the prompt asks for

- Make the preapproval gate unmistakable: approval before work, and a retroactive application refused with a specific reason.
- Show the deal: estimated practice cost, the published cost-share percentage, the program's share and the player's share.
- Derive the payment from actual practice cost and the published rate - never from a typed amount.
- Enforce the CRP stacking conflict: the same acreage cannot be in CRP and claim EQIP for the same practice year.
- Post one payment after the documented lag and make the receipt provably match the promise.
- Turn conservation work into a story about the farm's long-term condition, not a paperwork grind.
- Guided Farm: a Conservation card in the plan queue, a "Preapprove -> Do the work -> Get paid" ribbon, a practice picker with estimated shares and a status tracker.
- Manual: Records -> Programs -> EQIP, the practice planner, preapproval application, completion evidence, payment history and More Tools entries.
- AI cockpit: a trace of preapproval, waiting, the practice, completion filing and payment, or a rejection for doing the work first.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Find EQIP with practices, share percentage and deadline | partial | partial | partial | Programs desk lists records by kind (`programs-desk.tsx:622-669`); EQIP terms and rate live engine-side (`programs.ts:143-151`, `calibrated-finance.ts:339-374`); no EQIP card renders them |
| Three-step ribbon (preapprove, work, paid) | no | no | no | No component models the sequence; the only hint is the description string at `programs.ts:508` |
| Practice planner with cost basis and share split | no | no | no | `apply_eqip_preapproval` takes only field and practice (`programs.ts:1403-1508`); no planner exists and no split bar is rendered |
| Field eligibility with reasons and CRP check | no | no | partial | The preapproval tool rejects unknown fields and `crp_planting` noncompliance (`programs.ts:1418-1435`, `:1482-1485`); no UI shows the eligible fields or CRP parcels |
| Request preapproval and track its status | partial | partial | partial | The tool is a specialist quick action (`office-dialog.tsx:609-620`, `action-catalog.ts:2664-2705`); the raw key `eqip_preapproval:year:field:practice` appears in "Applications on file" (`programs-desk.tsx:561-601`) |
| Start the practice only after approval | no | no | partial | `apply_grant` refuses with `PRACTICE_BEFORE_APPROVAL` (`language.ts:110`); the work order is not gated in the UI |
| File completion evidence | no | no | partial | No EQIP-specific completion surface; generic program records only |
| Payment receipt reconciling promise and paid share | partial | partial | partial | Generic receipt prints up to four cents fields (`action-dialog.tsx:883-975`); financial rows group payment, AGI, limit, premium and clawback (`program-plan.ts:221-305`); no promised-vs-settled reconciliation |
| Status tracker with dates and rejection reason | partial | partial | partial | `programTimeline` reads dated keys (`program-plan.ts:364-395`, `programs-desk.tsx:163-215`); no preapproval -> approved -> work -> paid ladder |
| Payment history inspectable | partial | partial | partial | Program records are listed and selectable (`programs-desk.tsx:604-760`); no EQIP-specific application detail |
| AI trace of preapproval, work and payment | no | no | partial | `apply_eqip_preapproval` and `apply_grant` have no domain prefix in `decision-trace.ts` (`:3-95`) and group as `other` |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No Conservation card or ribbon.** Nothing in the plan queue or Programs desk shows the three-step model (`programs-desk.tsx:453-559` has only counts).
- **No practice planner.** The preapproval tool takes a field and a practice (`programs.ts:1403-1508`) but there is no practice description, cost breakdown, acre field or split bar.
- **The share split is never shown.** The 50% EQIP share and per-acre cap (`programs.ts:508`, `calibrated-finance.ts:371-374`) are engine facts with no player-facing line.
- **The preapproval key is raw.** `eqip_preapproval:0:hill-quarter:cover_crop` is printed in mono in "Applications on file" (`programs-desk.tsx:582`).
- **No CRP conflict notice.** The engine reads CRP state for the conflict (`programs.ts:1482-1485`), but no UI names the CRP parcels or offers another field.
- **No work-order gate.** The approved-application link to a work order does not exist in the UI; a retroactive attempt is only explained by a code sentence (`language.ts:110`).
- **No promised-vs-paid receipt.** The generic receipt has no cost basis, no program share and no discrepancy card (`action-dialog.tsx:883-975`).
- **No tracker.** There is no `preapproval -> approved -> work complete -> payment due -> paid` list with dates.
- **No teaching.** No EQIP objective (`tutorial.ts:97-173`), no glossary entry for cost-share or preapproval, no hint (`hints.ts:3-42`).

## Proposed UX

- **Conservation card (Guided Farm plan queue):** practice icon, `EQIP pays 50%`, one eligible practice with `Est. $8,000 total - Program $4,000 / You $4,000`, a next deadline and the three-step ribbon as a text list first (`Preapprove -> Do the work -> Get paid`, current step marked).
- **Practice planner:** practice select, field picker grouped with eligibility reasons, a bounded whole-acre field defaulted to eligible acres with an `acres` unit chip, read-only cost lines (materials, machine, labour) that add to the published cost basis, and a split bar with the text equivalent "Program pays $2,000, you pay $2,000". Nothing about the share is editable.
- **Eligibility chips:** `Field eligible`, `Not in CRP this year`, `No prior EQIP claim on this practice acre` - pass or fail with a reason, and a CRP notice naming the parcels and year with "Pick another field".
- **Preapproval review:** practice, field, acres, cost basis, program share, your share, eligibility chips and the warning "Do not start the work before approval" in one block, with the shares labelled "estimated until the practice is complete".
- **Application detail:** status, reference, field, practice, cost basis, share, approval date, work-order link, completion checklist and payment due day.
- **Status tracker:** `preapproval -> approved -> work complete -> payment due -> paid` with dates and any rejection reason; the disabled work-order button always carries "waiting on preapproval" or the rejection reason and date.
- **Payment receipt:** promised share, settled share, a reconciliation line (match or difference explained), the ledger entry and a NAV delta; a discrepancy card with promised, paid, reason and a report affordance.
- **Manual path:** Records -> Programs -> EQIP, planner, preapproval, completion evidence, payment history and More Tools entries for status and filing.
- **AI cockpit:** a trace card showing preapproval, the wait, the practice work, completion filing and payment in order, with a start-before-approval attempt visibly rejected.

## Data and server needs

- Project `get_programs` EQIP rows (applications, preapprovals, payments, pool, deadlines) into a typed EQIP desk view (`observe.ts:1303-1420`).
- Publish practice cost basis, share percentage, per-acre cap and payment lag from the calibrated program terms (`programs.ts:143-151`, `calibrated-finance.ts:339-374`).
- Return the CRP parcels and year to the conflict notice (`observe.ts:1383-1387`).
- Expose `apply_eqip_preapproval` and the EQIP cost-share claim through curated action fields instead of the generic schema (`action-catalog.ts:2606-2705`).
- Publish the scheduled payment and its due day so the tracker can render the lag.
- Map `apply_eqip_preapproval` and `apply_grant` into `decision-trace.ts` (`:3-95`).

## Accessibility

- The split bar has a text equivalent ("Program pays $2,000, you pay $2,000") and the percentage in words.
- Status chips are text plus icon plus colour; the tracker is a text list with dates.
- Costs and shares use tabular figures with units; an unpublished cost reads "not published", never $0.
- Forms group fields and attach errors to them.
- Reduced motion disables ribbon transitions; the step text remains.
- Keyboard path: Conservation card -> planner (practice -> field -> acres -> Apply) -> review -> confirm; Escape closes with a discard guard and focus returns to the card.
- At 360 px the split bar, ribbon and application detail stack with no horizontal overflow; rows and chips are 44 px; axe is clean on EQIP page, planner and receipt; visible labels match accessible names ("Request preapproval", "File completion").

## Player mental model and learnability

- **Prerequisites:** the student knows a practice has a cost and that a program can share it.
- **Likely misconception:** do the work first, get reimbursed. The ribbon and planner warning must say preapproval comes first.
- **First success:** estimate a small practice, read the split "Program $X / You $Y", and receive a preapproval with a reference.
- **Teaching order:** estimate, preapprove, do the work, prove completion, get paid, then reconcile the receipt.
- **Safe practice:** the planner is non-committal and the first practice is small, so sizing mistakes cost nothing.

## Usability risks

- **Starting work before approval** - prevention: the work order enables only after approval; recovery: the refusal explains that work already done cannot be paid and what eligible remainder exists.
- **Claiming EQIP on CRP ground** - prevention: an eligibility chip in the planner; recovery: choose different ground or practice, with the CRP parcels shown.
- **Trusting the promised share as the paid share** - prevention: the receipt reconciles promised versus settled; recovery: a discrepancy card gives the reason and a report affordance.
- **Losing the application state** - prevention: the tracker persists across visits; recovery: the history list reopens any application.
- **A greyed work-order button with no reason** - prevention: the button carries "waiting on preapproval" or the rejection reason and its date; recovery: the tracker links to the pending application.
- **An estimated share read as paid, or a missing cost read as $0** - prevention: shares are labelled "estimated" and an unpublished cost line says "not published"; recovery: the receipt reconciles promise and payment.

## Emotional experience and pacing

- **Before:** optimism - "the government pays half".
- **During:** procedure with mild impatience while preapproval is pending.
- **After:** satisfaction if the receipt matches; trust if a difference is explained.
- **Peak and ending:** the receipt matching the promise is the peak; the field's practice history is the ending. Remove any bait-and-switch suspicion.

## Juice and feedback moments

- **Preapproval granted** (level 2): the ribbon advances to "Approved - you may start" and the work order appears; reduced motion: instant; sound: stamp, opt-in.
- **Cost-share paid** (level 3): the receipt reconciles promised and paid lines; reduced motion: final values; sound: cash, opt-in.
- **Payment discrepancy** (level 1): a calm card, not an alarm, with promised, paid and the reason; reduced motion: same; sound: none.

## Open questions

- After the first practice, does the preapproval gate feel like fairness or like friction?
- Should the split be led by dollars or by percentage?
- How much payment lag teaches patience without boring the player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can pick a practice, see the share split and request preapproval without JSON.
- [ ] Starting the practice before approval is blocked with a clear explanation.
- [ ] The CRP stacking conflict is surfaced and blocked.
- [ ] The payment is derived from practice cost and published share, not from a typed amount.
- [ ] The receipt reconciles promised and paid cost-share, and any difference is explained, not hidden.
- [ ] One payment posts after the lag and survives the year boundary and NAV.
- [ ] The application, work and payment history remain inspectable.
- [ ] No raw tool name, JSON or field id appears on the EQIP surface; the split reads as dollars and a percentage in words.
- [ ] The review step shows practice, field, acres, cost basis, both shares, eligibility chips and the approval-first warning before submit.
- [ ] Applying and payment each end in a receipt stage with a next step, in one shell with the planner, tracker and receipt.
- [ ] The work order is never disabled without a visible reason; an unpublished cost reads "not published", never $0.
- [ ] At 360 px the EQIP page and planner have no horizontal overflow, targets are 44 px, axe is clean, and a test names the start-before-approval rejection.

## Core dependencies (out of scope)

- Cost-share math, practice cost basis, payment lag, eligibility checks, calibration bands and posting are engine-owned (`programs.ts:143-151`, `calibrated-finance.ts:339-374`); the UI presents the split and reconciles the result.
- CRP enrollment state belongs to the CRP program; the UI reads it for the conflict check.
- Field conservation condition is derived by the environmental systems; the UI displays it.
