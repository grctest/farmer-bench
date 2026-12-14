# EQIP cost-share - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-08-eqip-cost-share.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Preapproval, the CRP and conservation gates, the state-bound cost basis and the lagged payment are all real engine behaviour, but the dashboard offers no three-step ribbon, practice planner, split bar, status tracker or promised-vs-paid receipt - a student can only reach EQIP through generic specialist forms.

## What the prompt asks for

- A Conservation card in the plan queue with a three-step ribbon "Preapprove → Do the work → Get paid" and a practice picker showing estimated shares.
- A practice planner with a field picker, acres, published cost breakdown, a split bar "Program $X / You $Y" and pass/fail eligibility chips.
- A preapproval gate that is unmistakable: approval before the practice, and a retroactive application refused with a specific reason.
- A status tracker: preapproval → approved → work complete → payment due → paid, with dates and rejection reasons.
- A CRP conflict notice naming the parcels and offering another field, surfaced and blocked.
- A payment receipt that reconciles the promised share against the settled share, with any difference explained - never a silent difference.
- Failure and recovery for work done before approval, missing documents, conservation noncompliance, invalid application, duplicate claim and payment discrepancy.
- An AI trace showing preapproval, the wait, the practice, completion filing and payment - or the start-before-approval rejection.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Conservation card and three-step ribbon | no | no | no | No EQIP component exists in `src/_astro/src`; the only mentions are the specialist tools and `land-enterprise` (`action-catalog.ts:900-906`) |
| Practice planner with split bar and chips | no | partial | no | `apply_eqip_preapproval` takes a field and practice (`tools/registry/programs.ts:1405-1506`); the form is the generated schema with dozens of unrelated keys (`input-schema-fallbacks.json`), and no split bar exists |
| Preapproval gate with specific refusal | no | partial | partial | Preapproval is required for payment (`tools/registry/programs.ts:910-922`); `PRACTICE_BEFORE_APPROVAL` names the enabling tool (`:897-909`); the journal shows only the code sentence (`journal-panel.tsx:159-224`) |
| Status tracker with dates | no | partial | no | Preapprovals are string markers `eqip_preapproval:year:field:practice` (`tools/registry/programs.ts:213-219`) and claims `eqip:field:practice:year` (`:231-237`); no record or desk reads them as status |
| CRP conflict surfaced and blocked | no | partial | no | EQIP conflicts with CRP in the definition (`tools/registry/programs.ts:140-166`) and returns `PROGRAM_CONFLICT` (`:792-798`, `:1479-1485`); no CRP parcel notice exists in the client |
| Payment receipt reconciling promised vs paid | no | partial | partial | The claim returns `paymentCents`, `advertisedPaymentCents`, `eligibleCostCents`, `costSharePct`, `paymentBasis` and `reimbursementLagDays` (`tools/registry/programs.ts:1106-1150`); the ticket machinery (`settlement-preview.ts:36-52`, `:262-310`) does not recognise `paymentCents` as a net key |
| Conservation noncompliance explained | no | partial | no | `CONSERVATION_NONCOMPLIANCE` on `crp_planting` violations (`tools/registry/programs.ts:1468-1478`, `:990-994`); no UI explains what restores eligibility |
| AI trace of the sequence | no | no | partial | `DecisionTracePanel` aggregates tool counts and errors by domain (`decision-trace.ts:166-241`); the transcript shows calls, codes and summaries (`RunDetail.tsx:607-620`) |

Legend: yes = the mode has a working, feature-specific path; partial = reachable only through a generic desk, form or trace; no = no mode-specific support.

## Gaps

- The three-step ribbon, the practice picker and the split bar do not exist; the EQIP tools are only specialist buttons labelled by humanized tool name (`action-catalog.ts:1222-1243`).
- The preapproval is invisible as status: it is a string marker in `programsState.applications` (`tools/registry/programs.ts:213-219`), and `collectEntityRecords` cannot turn strings into records (`records.ts:189-224`), so `ProgramsDesk` never lists it.
- `apply_eqip_preapproval` ignores caller cost, acres and approved (`tools/registry/programs.ts:1413-1415`) and returns `ignoredArgs` (`:1502`); the form still invites those inputs, inviting the exact "I typed it, so it counts" misconception.
- The CRP conflict is only a post-submit `PROGRAM_CONFLICT` with the raw applications array (`tools/registry/programs.ts:1479-1485`); no parcel list, no alternative-field affordance.
- The practice planner has no cost basis; the claim computes it from work-order or recorded cost with a calibrated fallback (`tools/registry/programs.ts:962-985`) and discloses the fallback note (`:1119-1130`), but the player sees that only after committing.
- There is no status tracker and no preapproval decision date; the only cost-share deadline is keyed to `cost_share:`/`program_doc:cost_share` markers (`observe-alerts.ts:938-946`), which an `eqip_preapproval:` or `eqip:` marker does not match.
- The payment appears as a `grant_payment` deadline with an amount and no enabling tool (`observe-alerts.ts:471-490`); the receipt has no reconciliation line, and `settlementPreview` returns undefined because `paymentCents` is not a recognised net key (`settlement-preview.ts:36-52`).
- `language.ts` has no entries for `PRACTICE_BEFORE_APPROVAL`, `ALREADY_PREAPPROVED`, `CONSERVATION_NONCOMPLIANCE`, `ALREADY_APPLIED` or `PROGRAM_CONFLICT`, so refusals fall back to humanized codes (`language.ts:3-38`).
- `hints.ts` has no EQIP hint (`hints.ts:3-32`), `glossary.ts` has no cost-share, preapproval or CRP entry, and `suggestions.ts` never proposes a conservation practice (`suggestions.ts:97-341`).
- The application, work and payment history is not inspectable: there is no list of past EQIP preapprovals, claims or receipts anywhere.

## Proposed UX

- **Conservation card** in the Guided plan queue and Office → Programs → EQIP: the three-step ribbon with the active step, one eligible practice summary with "you pay / program pays", and a next-deadline line.
- **Practice planner:** practice description, field picker, acres, the published cost breakdown, a split bar with a text equivalent ("Program pays $2,000, you pay $2,000"), eligibility chips (field state, CRP, prior claim, conservation compliance) and a non-committal estimate that updates as the field or acres change.
- **Preapproval application:** review with the field, practice, acres and estimated shares, a note that "the program decides the amount from the field and practice; your typed cost does not change it", and a submitted state with a reference and expected decision date.
- **Status tracker:** preapproval pending → approved → work complete → payment due → paid, with dates, a rejection reason and a next action at every stage.
- **CRP conflict notice:** the parcels in CRP for the year, the practice involved, and a "choose another field" list.
- **Payment receipt:** promised share, settled share, a reconciliation line (match / difference explained), the fallback-cost note when the basis was a band, and the ledger entry.
- **Primary flow:** (1) the card lists practices with shares; (2) Plan shows the split and chips; (3) Request preapproval returns a reference; (4) approval turns the work order on; (5) completion filing previews the payment date; (6) the receipt reconciles; (7) the field's practice history shows the result.

## Data and server needs

- Add an `eqip` desk projection parsed from `eqip_preapproval:`, `eqip:` and `eqip_paid:` markers and the `programsState.funds` paid keys (`tools/registry/programs.ts:213-237`, `:1092-1100`): field, practice, year, status, preapproved day, cost basis, share, payment and due day.
- Expose the CRP parcel state and the conservation violation that blocks EQIP, so the conflict notice and the noncompliance card can render (`tools/registry/programs.ts:1468-1478`).
- Extend `get_programs` (`observe.ts:1300-1450`) or add a dedicated read tool for EQIP applications, since it currently reports only FSA and CRP.
- Make the claim's `paymentCents` reconcilable: emit a `netCents` alias or teach `settlement-preview.ts` the `paymentCents`/`advertisedPaymentCents` pair so the ticket (`:262-310`) can show promised vs paid.
- Add a deadline for the preapproval decision and the payment due date, and give the `grant_payment` deadline an enabling tool (`observe-alerts.ts:471-490`).
- Project the practice work-order link (`practiceWorkOrderIds`, `tools/registry/programs.ts:1143`) so the tracker can jump from approval to the work order.
- Keep hidden selection and cost-basis internals server-side; the existing tool output already carries the fields the UI needs.

## Accessibility

- The split bar has a text equivalent ("Program pays $2,000, you pay $2,000").
- Status chips are text plus icon plus colour.
- Costs and shares use tabular figures with units.
- The tracker is a text list with dates.
- Forms group fields and attach errors to them.
- Reduced motion disables ribbon transitions; the step text remains.

## Player mental model and learnability

- **Prerequisites:** the student knows a practice has a cost and that a program can share it.
- **Likely misconception:** do the work first, get reimbursed. The three-step ribbon and the planner warning must say preapproval comes first.
- **First success:** estimate a small practice, read the split "Program $X / You $Y", and receive a preapproval with a reference.
- **Teaching order:** estimate, preapprove, do the work, prove completion, get paid, then reconcile the receipt.
- **Safe practice:** the practice planner is non-committal and the first practice is small, so sizing mistakes cost nothing.

## Usability risks

- **Starting work before approval** - prevention: the work order only enables after approval; recovery: the refusal explains that work already done cannot be paid and what eligible remainder exists.
- **Claiming EQIP on CRP ground** - prevention: an eligibility chip in the planner; recovery: choose different ground or a different practice, with the CRP parcels shown.
- **Trusting the promised share as the paid share** - prevention: the receipt reconciles promised versus settled; recovery: a discrepancy card gives the reason and a report affordance.
- **Losing the application state** - prevention: the status tracker persists across visits; recovery: the history list reopens any application.
- **Typing a cost and expecting it to bind** - prevention: the form marks cost and acres as advisory and the copy says the program derives the amount (`tools/registry/programs.ts:1413-1415`); recovery: the result lists `ignoredArgs`.

## Emotional experience and pacing

- **Before:** optimism - "the government pays half".
- **During:** procedure with mild impatience while preapproval is pending.
- **After:** satisfaction if the receipt matches; trust if a difference is explained.
- **Peak and ending:** the receipt matching the promise is the peak; the field's practice history is the ending. Remove any bait-and-switch suspicion.

## Juice and feedback moments

- **Preapproval granted** (Guided Farm level 2, Manual 1, AI cockpit 0): the ribbon advances to "Approved - you may start" and the work order appears; reduced motion: instant; sound: stamp, opt-in.
- **Cost-share paid** (Guided Farm level 3 as a rare milestone, Manual 1, evidence 0): the receipt reconciles promised and paid lines, ending on the settled values; reduced motion: final values; sound: cash, opt-in.
- **Payment discrepancy** (Guided Farm level 1 as a decision surface): a calm card, not an alarm, with promised, paid and the reason; reduced motion: same; sound: none.

## Open questions

- After the first practice, does the preapproval gate feel like fairness or like friction?
- Should the split be led by dollars or by percentage?
- How much payment lag teaches patience without boring the player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can pick a practice, see the share split and request preapproval without reading JSON or a tool name.
- [ ] Starting the practice before approval is blocked with a clear explanation.
- [ ] The CRP stacking conflict is surfaced and blocked.
- [ ] The payment is derived from practice cost and published share, not from a typed amount.
- [ ] The receipt reconciles promised and paid cost-share, and any difference is explained, not hidden.
- [ ] One payment posts after the lag and survives the year boundary and NAV.
- [ ] The application, work and payment history remain inspectable.

## Core dependencies (out of scope)

- Cost-share math, practice cost basis, payment lag, eligibility checks, calibration bands and posting are engine-owned; the UI presents the split and reconciles the result.
- CRP enrollment state belongs to the CRP program; the UI reads it for the conflict check.
- Field conservation condition is derived by the environmental systems; the UI displays it.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The three-step ribbon, the practice picker and the split bar do not exist; the EQIP tools are only specialist buttons labelled by humanized tool name (`action-catalog.ts:1222-1243`). - still open
  - The preapproval is invisible as status: it is a string marker in `programsState.applications` (`tools/registry/programs.ts:213-219`), and `collectEntityRecords` cannot turn strings into records (`records.ts:189-224`), so `ProgramsDesk` never lists it. - still open
  - `apply_eqip_preapproval` ignores caller cost, acres and approved (`tools/registry/programs.ts:1413-1415`) and returns `ignoredArgs` (`:1502`); the form still invites those inputs, inviting the exact "I typed it, so it counts" misconception. - still open
  - The CRP conflict is only a post-submit `PROGRAM_CONFLICT` with the raw applications array (`tools/registry/programs.ts:1479-1485`); no parcel list, no alternative-field affordance. - still open
  - The practice planner has no cost basis; the claim computes it from work-order or recorded cost with a calibrated fallback (`tools/registry/programs.ts:962-985`) and discloses the fallback note (`:1119-1130`), but the player sees that only after committing. - still open
  - There is no status tracker and no preapproval decision date; the only cost-share deadline is keyed to `cost_share:`/`program_doc:cost_share` markers (`observe-alerts.ts:938-946`), which an `eqip_preapproval:` or `eqip:` marker does not match. - still open
  - The payment appears as a `grant_payment` deadline with an amount and no enabling tool (`observe-alerts.ts:471-490`); the receipt has no reconciliation line, and `settlementPreview` returns undefined because `paymentCents` is not a recognised net key (`settlement-preview.ts:36-52`). - still open
  - `language.ts` has no entries for `PRACTICE_BEFORE_APPROVAL`, `ALREADY_PREAPPROVED`, `CONSERVATION_NONCOMPLIANCE`, `ALREADY_APPLIED` or `PROGRAM_CONFLICT`, so refusals fall back to humanized codes (`language.ts:3-38`). - still open
  - `hints.ts` has no EQIP hint (`hints.ts:3-32`), `glossary.ts` has no cost-share, preapproval or CRP entry, and `suggestions.ts` never proposes a conservation practice (`suggestions.ts:97-341`). - still open
  - The application, work and payment history is not inspectable: there is no list of past EQIP preapprovals, claims or receipts anywhere. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
