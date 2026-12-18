# EQIP cost-share - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/program-08-eqip-cost-share.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the engine enforces preapproval before an EQIP claim, refuses work done before approval, resolves the shared cost from a recorded practice cost or completed work-order expenses with a flagged calibrated fallback, and the claim now posts a receivable, schedules the lagged payment and returns the cost-share percentage, per-acre rate, eligible cost, advertised payment and settled payment so the receipt can be read. But the dashboard still has no Conservation card or three-step ribbon, no practice planner with a share split, no preapproval status tracker, no CRP conflict notice and no explicit promised-versus-paid reconciliation card. The preapproval itself stores only a key, with no acres or cost to promise, and EQIP has no derived row in `get_programs`.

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
| Find EQIP with practices, share percentage and deadline | partial | partial | partial | EQIP terms live in `COST_SHARE_DEFINITIONS` (`programs.ts:142-157`) and the calibrated band (`calibrated-finance.ts:345-373`); the only player-facing EQIP name is the tool label (`tool-labels.ts:31`); records list generically (`programs-desk.tsx:490-495`, `:617-664`) |
| Three-step ribbon (preapprove, work, paid) | no | no | no | No component models the sequence; the closest text is the tool description (`programs.ts:1414`) and the claim's ordered checks (`:851-965`); the plan tray has no program entry (`plan-tray.tsx`) |
| Practice planner with cost basis and share split | no | no | no | `apply_eqip_preapproval` takes only field and practice (`programs.ts:1415-1510`); the cost basis is resolved only at claim time (`:403-439`); no planner or split bar exists |
| Field eligibility with reasons and CRP check | no | no | partial | Preapproval rejects an unknown field (`programs.ts:1420-1435`), `crp_planting` noncompliance (`:1472-1482`) and program stacking (`:1483-1489`); `get_programs` now returns CRP parcels (`src/farmbench/tools/registry/observe.ts:1375-1407`) but no UI shows them |
| Request preapproval and track its status | partial | partial | partial | It is a generic specialist quick action (`office-dialog.tsx:1050-1076`; fallback `action-catalog.ts:2693-2717`); the raw key `eqip_preapproval:year:field:practice` appears in "Applications on file" (`programs-desk.tsx:556-597`, id at `:577`); no status view |
| Start the practice only after approval | no | no | partial | `apply_grant` refuses `PRACTICE_BEFORE_APPROVAL` (`programs.ts:901-913`; sentence `language.ts:114-115`); the work order is not gated, linked or labelled in the UI |
| File completion evidence | no | no | partial | No EQIP completion surface; the claim accepts completed work orders or a recorded practice cost (`programs.ts:826-843`, `:403-439`); no tool writes the recorded practice cost (`engine/programs.ts:212-226` has no caller) |
| Payment receipt reconciling promise and paid share | partial | partial | partial | The shared receipt is detail-driven (`action-dialog.tsx:1043-1133`); the claim returns share, rate, eligible cost, advertised and settled payment (`programs.ts:1110-1142`); no reconciliation line or discrepancy card |
| Status tracker with dates and rejection reason | partial | partial | partial | `programTimeline` reads dated keys (`program-plan.ts:366-397`; `programs-desk.tsx:158-210`); the preapproval key carries no date and there is no preapproval -> approved -> work -> paid ladder |
| Payment history inspectable | partial | partial | partial | Program records are listed and selectable (`programs-desk.tsx:604-760`); the paid marker is a funds key (`programs.ts:223-239`, `:1096-1104`), not a record; no EQIP application detail |
| AI trace of preapproval, work and payment | no | no | partial | `apply_eqip_preapproval` and `apply_grant` have no domain mapping in `decision-trace.ts:5-103` and group as `other` |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No Conservation card or ribbon.** Nothing in the plan queue or Programs desk shows the three-step model (`programs-desk.tsx:532-554` has counts only; `plan-tray.tsx` has no program entry).
- **No practice planner.** The preapproval tool takes a field and a practice (`programs.ts:1415-1510`) but there is no practice description, cost breakdown, acre field or split bar.
- **The share split is never shown before the claim.** The 50% share and per-acre cap (`programs.ts:145-157`, `calibrated-finance.ts:367-373`) are engine facts; they appear only in the claim result (`programs.ts:1117-1119`).
- **The preapproval key is raw.** `eqip_preapproval:0:hill-quarter:cover_crop` is printed in mono in "Applications on file" (`programs-desk.tsx:577`).
- **No CRP conflict notice.** The engine reads CRP state for the conflict (`programs.ts:1483-1489`, `:994-998`) and `get_programs` now publishes the CRP parcels (`observe.ts:1375-1407`), but no UI names the parcels or offers another field.
- **No work-order gate.** The approved-application link to a work order does not exist; a retroactive attempt is only explained by a code sentence (`language.ts:114-115`).
- **No promised-vs-paid receipt.** (partially fixed) The receipt can now show advertised and settled cents plus the cost basis (`programs.ts:1110-1142`), but there is no reconciliation line, no match/difference verdict and no discrepancy card.
- **No tracker.** There is no `preapproval -> approved -> work complete -> payment due -> paid` list with dates.
- **No teaching.** No EQIP objective in `tutorial.ts:99-175`, no cost-share or preapproval glossary entry in `glossary.ts` (1-1124), and no hint in `hints.ts:4-54`.
- **(new) The preapproval promises nothing.** It records only the key (`programs.ts:1447-1505`) - no acres, cost basis, share or decision date - so a receipt cannot later reconcile against the original promise.
- **(new) The recorded-practice-cost path has no writer.** `filedProgramPracticeCostCents` reads `program_practice_cost:` entries (`engine/programs.ts:212-244`), but no tool creates them; only the work-order ledger path and the calibrated fallback are reachable (`programs.ts:403-439`).
- **(new) Any completed work order on the field counts as the practice.** The claim collects every completed work order by `fieldId` with no practice filter (`programs.ts:826-834`), and their expense debits become the cost basis (`:364-384`); an unrelated completed job can satisfy the practice gate and inflate the cost.
- **(new) A calibrated fallback can pay on a synthesized cost.** When no real cost is found, the payment uses the per-acre band (`programs.ts:434-438`) and only the receipt details flag it (`:1123-1133`, `:1139-1141`).
- **(new) EQIP is absent from `get_programs`.** The derived readout covers FSA and CRP only (`observe.ts:1330-1407`); EQIP applications, preapprovals and payments are not projected.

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

- Project `get_programs` EQIP rows (applications, preapprovals, payments, pool, deadlines) into a typed EQIP desk view (`observe.ts:1304-1411` currently has none).
- Persist the preapproval's proposed acres and cost basis so the promise exists to reconcile (`programs.ts:1447-1505`).
- Publish practice cost basis, share percentage, per-acre cap and payment lag before the claim; the claim already returns them after (`programs.ts:1110-1142`; terms at `:145-157`, `calibrated-finance.ts:345-373`).
- (done) CRP parcels are returned by `get_programs` (`observe.ts:1375-1407`); the conflict notice still needs a UI.
- (done) The scheduled payment and its due day are returned and projected as a deadline (`programs.ts:1047-1060`; `observe-alerts.ts:546-571`).
- Expose `apply_eqip_preapproval` and the EQIP cost-share claim through curated action fields instead of the generic schema (`action-catalog.ts:2693-2717`).
- Map `apply_eqip_preapproval` and `apply_grant` into `decision-trace.ts` (`:5-103`).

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
- **A completed but unrelated work order counted as the EQIP practice** - prevention: bind the practice gate and cost to the preapproved practice, or say on screen which work orders were counted (`programs.ts:826-834`); recovery: the receipt lists the work orders behind the cost.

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
- How much payment lag teaches patience without boring the player? The engine uses the 60-day minimum of a 60-120 band.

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

- Cost-share math, practice cost basis, payment lag, eligibility checks, calibration bands and posting are engine-owned (`programs.ts:312-439`, `:1001-1155`, `calibrated-finance.ts:345-373`); the UI presents the split and reconciles the result.
- CRP enrollment state belongs to the CRP program; the UI reads it for the conflict check.
- Field conservation condition is derived by the environmental systems; the UI displays it.
