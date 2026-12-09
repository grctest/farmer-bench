# The acreage-report and spot-check farmer

## Verdict
Playable with manual fallback: the FSA filing, document-closure, stacking, and spot-check evidence loop is reachable only through Manual mode's schema forms; Guided Farm exposes no programme action, no FSA desk, and no structured spot-check readout.

## Player loop
The player runs a fully-paid farm whose edge is reporting accuracy, not yield. Each year they read base acres, APH, planted history, filed acres, stacking state, and the election/report/payment deadlines; file an acreage report keyed to what was actually planted; elect ARC or PLC (which can also carry `answers.filedAcres`); close every required programme document; keep stacked programmes conflict-free; then pass the payment-day tolerance spot check so the FSA payment and any receivable/haircut settle. A second cycle repeats the same filing and closure ritual at the year boundary.

## Required actions
- Read state: `get_fsa_payment`, `get_upcoming_obligations`, `get_programs`, `get_field_status`, `get_observation`.
- File and elect: `file_acreage_report` (crop/commodity, `filedAcres`/`acres`, year aliases), `apply_grant` (`program_id: arc_plc`, `answers.filedAcres`).
- Close and stack: `close_program_documents` (known `programId` or explicit `requiredDocuments`, plus `documents`/`references`).
- Advance: `end_phase`, `advance_one_day`; the payment-day spot check and Night settlement happen on the clock.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Discover FSA state | None | Yes — `get_fsa_payment`/`get_upcoming_obligations` form, result lands in Inbox | Job only | No FSA card; spot-check, base acres and payment data only appear as Inbox text/raw JSON |
| File acreage report | None | Yes — generated schema form | Job only | `program_id` is free text; no crop-year picker, no "already filed" replacement view, no planted-history prefill |
| ARC/PLC election | None | Yes — `apply_grant`, nested `answers` object via key/value editor | Job only | No election wizard; stacking conflicts are only discovered by a rejected submit |
| Close documents | None | Yes — array fields typed as comma-separated values | Job only | No checklist of open documents; no closure status readout |
| Spot check | None | Yes — payment-day result inside `get_fsa_payment` Inbox entry | Job only | No tolerance math, over/under-filing code, or withheld-payment card |
| Receivables / haircut | None | Read-only tool result in Inbox | Job only | No receivable timeline or NAV treatment view |
| Deadlines | Partial — Journal "Deadlines" tab lists kind/days/amount only (`journal-panel.tsx:261`) | Yes — DeadlineList groups by window and renders an enabling-tool chip (`evidence-lists.tsx:337`) | None | Guided deadline rows are not actionable and do not name the filing tool |
| Plan queue | Yes — batches up to 12 calls into one round (`plan.ts:97`) | Yes — staged batch | No | No programme actions exist in the Guided catalog to batch |

## Critical gaps
1. **No Guided programme path at all.** The action catalog covers 34 generic chores and contains no `file_acreage_report`, `apply_grant`, `close_program_documents`, or `get_fsa_payment` (`action-catalog.ts:41-337`). The whole persona is Manual-only.
2. **Spot-check evidence is buried.** The spot-check result is exposed through `get_fsa_payment`, and the Inbox renders it as prose plus an optional raw payload (`inbox-card.tsx:132-144`). A player cannot see tolerance percentage, planted-vs-filed acres, or the withholding consequence at a glance.
3. **Programme ids and documents are free text.** No `programId` entity picker exists (`PlayScreen.tsx:239-274`); document lists are comma-separated array inputs (`schema-form.tsx:583-611`).
4. **No scenario or ruleset selection.** Session creation accepts mode (fixed to manual), participant, seed, days, practice, blind seed, observability, stance, and round budget (`protocol.ts:516-531`), so the "fully-paid programme farm" opening cannot be chosen from any screen.
5. **Inbox is the only evidence surface.** There is no program ledger, no filed/closed markers, and no link from a deadline to the enabling tool in Guided.

## Recommended UX
- Add a **Programs desk** card to Guided Farm fed by existing read-only tools: rows for each programme with base acres, planted history, filed acres, spot-check status, payment/haircut, receivable balance, and open documents. Row actions: File report, Elect ARC/PLC, Close documents, Read payment.
- Render `get_fsa_payment` as a structured card (filed vs planted acres, tolerance %, pass/fail code, withheld amount) rather than raw Inbox text; keep raw JSON behind a disclosure.
- Add a **document checklist** for `close_program_documents` that shows open/filed/closed documents and blocks submit until required documents are present.
- Prefill `file_acreage_report` from the selected field/crop and show the planted-acres evidence the spot check will use before the player submits.
- Make Guided deadline rows actionable by wiring the `enablingTool` chip into the same action dialog used elsewhere.
- Add `programId`, `cropYear`, and document-id entity pickers sourced from the current observation.

## Priority
- **P0:** structured spot-check/payment readout and a working deadline-to-tool link; without them the player cannot tell whether a report passed.
- **P1:** Programs desk with file/elect/close actions and planted-history prefill.
- **P2:** programme-year history, receivable timeline, and stacking preflight.

## Acceptance script
1. Open `/game`, start a 365-day farm. Confirm the action groups contain no programme actions.
2. Open any action dialog, choose "Advanced: manual mode" (`GameScreen.tsx:804`) to reach `/play?session=…`.
3. Run `get_programs` and `get_fsa_payment`; confirm the readouts appear in the Inbox with details and raw data.
4. Select `file_acreage_report`; pick a crop, type the programme id and filed acres; preview, then submit. Confirm the result code and message appear in "Last turn" and the Inbox.
5. Re-file the same crop/year with a different acreage; confirm replacement semantics are visible somewhere in the UI (currently only the raw result).
6. Elect ARC/PLC with `apply_grant`; attempt a conflicting second programme and confirm the rejection is recoverable and leaves the form intact.
7. Close documents using a known programme id; omit a required document and confirm the rejection names it.
8. Advance to the payment day; call `get_fsa_payment` and confirm the spot-check result and any withheld amount are readable from the Inbox.
9. Cross the year boundary and repeat steps 4–8.

## Core dependencies (out of scope)
- **A-01:** two FSA deadline authorities remain published (the day-30 `FSA_ENROLMENT_DEADLINE_DAY` in reads and the `apply_grant` OR), so the signup window is contradictory. Needs one authority in `src/farmbench/engine/programs.ts`/`calibrated-finance.ts`.
- No programme-specific invariant is assumed to exist; verify `assertStateInvariants` coverage in core rather than treating this UI as proof.
- Lease-only acre evidence for `fsaPlantedAcresForCrop` is a core question, not a frontend fix.
