# EQIP cost-share - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-08-eqip-cost-share.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** EQIP preapproval and claim tools exist, but there is no practice planner, share split, three-step ribbon, status tracker or reconciled receipt, so the "approval before work" lesson is only learned by getting refused.

## What the prompt asks for

- A preapproval gate that is unmistakable: approval before practice work, retroactive applications refused with a reason.
- The deal shown clearly: estimated practice cost, published cost-share percentage, program share and player share.
- Payment derived from actual practice cost and published rate, never a typed amount.
- The CRP stacking conflict enforced and surfaced.
- One payment after the documented lag, with a receipt that reconciles promise vs paid.
- A three-step ribbon `Preapprove → Do the work → Get paid`, a practice picker and a status tracker.
- An AI trace of preapproval, waiting, practice, completion and payment, or a start-before-approval rejection.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Practice picker with estimated shares | no | partial | no | `get_programs` output in `InboxCard`; no planner |
| Preapproval application | no | partial | no | `apply_eqip_preapproval` form in `PlayScreen`; More tools in `GameScreen` |
| Three-step ribbon / status tracker | no | no | no | No application object is projected or drawn |
| Cost-share claim with derived payment | no | partial | no | `apply_grant` form; result prose only |
| CRP conflict notice | no | partial | no | `PROGRAM_CONFLICT` code in `JournalPanel`; CRP state not surfaced |
| Promise-vs-paid receipt | no | partial | no | Tool result text in inbox; no reconciliation card |
| Work order link after approval | no | partial | no | `start_work_order` and field operations exist, but no approval link |
| AI trace of the sequence | no | no | partial | `AIScreen` logs / `RunDetail` transcript |

## Gaps

- `GameScreen` has no Conservation card and no EQIP-specific action; the tools are generic entries in `ToolIndexDialog`.
- `apply_eqip_preapproval` ignores caller cost/acres by design, but the form still shows those fields with no explanation.
- There is no application record in `TurnContext`, so status, reference, approval date and payment due day cannot be displayed.
- The split (`program pays / you pay`) is never shown before applying.
- The receipt cannot reconcile promise vs paid because neither figure is projected.
- CRP parcels are not visible, so the conflict arrives as a refusal rather than a choice of ground.

## Proposed UX

- **Conservation card** in the plan queue when a practice is available: three-step ribbon with the current step highlighted and a `Next: preapprove` button.
- **Practice planner:** practice description, field picker, acres, cost breakdown (materials, machine, labour as published), a split bar with text ("Program pays $2,000, you pay $2,000") and eligibility chips (field state, CRP, prior claim) with pass/fail.
- **Application detail:** status, reference, field, practice, cost basis, share, approval date, work-order link, completion checklist and payment due day.
- **Status tracker:** preapproval → approved → work complete → payment due → paid, with dates and rejection reasons.
- **Payment receipt:** promised share, settled share, a reconciliation line (`match` or `difference explained: ...`) and the ledger entry.
- **CRP conflict notice:** which parcels are in CRP for which year, with `Pick another field`.
- **Primary flow:** browse practices → estimate → apply → wait for approval → work order appears with "Approved - you may start" → file completion → receipt reconciles.

## Data and server needs

- Add an `eqip` projection to `TurnContext`: applications (id, reference, fieldId, practice, acres, costBasisCents, sharePct, programShareCents, playerShareCents, status, submittedDay, decisionDay, approvalDay, paymentDueDay, paidCents, rejectionReason), plus CRP parcels for the conflict check.
- Project eligible practices with estimated costs so the planner is catalog-driven.
- Return structured `details` on preapproval/claim results (share split, payment, discrepancy reason).
- Link the approved application to its work order id.
- Keep eligibility calibration and payment lag server-side.

## Accessibility

- The split bar has a text equivalent; status chips are text + icon + colour.
- Costs and shares use tabular figures with units.
- The tracker is a text list with dates.
- Forms group fields and attach errors to them; dialogs trap focus.
- Reduced motion disables ribbon transitions; step text remains.

## Acceptance criteria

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
