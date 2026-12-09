# The labour-compliance farmer

## Verdict
**Playable with manual fallback** - filing, PPE, and payroll tools all exist and render in Manual, but Guided Farm has no compliance surface and the Deadline tab drops the enabling tool, so the paperwork loop is a manual tool-browser exercise.

## Player loop
- Orient: filing requirements, due days, filed records, PPE stock, hazard factor, wages payable, payroll deadline, injury notices.
- File the minimum-wage report and guest-worker plan on time; a late filing posts an immediate capped penalty.
- Buy PPE (respirator, gloves, goggles, hearing) that measurably cuts Night injury rolls.
- Pay payroll before the seven-day deadline; partial payments keep the remainder due and penalties accrue.
- Repeat the annual cycle and keep penalties at zero.

## Required actions
- Reads/orientation: `get_labour_compliance_status`, `get_safety_status`, `get_upcoming_obligations`, `get_observation`.
- Filings: `file_labour_compliance` with `filingId` (minimum_wage_report, guest_worker_plan, pesticide_applicator_filing).
- PPE: `buy_ppe` with `ppeId` and integer `quantity`.
- Payroll: `pay_payroll` with optional `amountCents`.
- Crew context: `hire_worker`, `get_worker_performance`, `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Compliance status read | No | Yes (inbox prose) | Partial | No structured filing list |
| File a labour record | No | Yes (`filingId` field) | Partial | No picker of valid filing ids |
| Buy PPE | No | Yes (`ppeId`, quantity) | Partial | No stock/hazard display |
| Pay payroll | No | Yes (pays the full wage bill) | Partial | No wages-due amount prefill; partial amount may not render |
| See payroll/no-filing deadline | Partial | Yes | Partial | Guided drops `enablingTool` |
| Safety/injury status | No | Yes (`get_safety_status`) | Partial | Not surfaced as a card |
| Hire/train crew | Partial | Yes | Partial | Guided hire/train forms are empty for schema-less tools |
| Fixed-seed replay | No | No | Yes | Human creation exposes only blind seed |

AI note: `/ai` can run a model over the same tool surface, but it cannot load this persona prompt or take over the current session; human sessions expose only `mode: 'manual'` in the protocol.

## Critical gaps
1. **No compliance card or Guided action.** `file_labour_compliance`, `buy_ppe`, and `pay_payroll` are absent from `action-catalog.ts`. Nothing in Guided shows filing status, PPE stock, hazard factor, or wages payable.
2. **Deadlines are dead ends in Guided.** The Deadlines tab renders kind, days, and amount only; the Manual DeadlineList renders `enablingTool` as a chip that opens the tool. The player sees a penalty coming but cannot jump to the filing.
3. **Ids must be typed.** The filing id and PPE id are plain string fields; entity pickers do not include filings or PPE. In Manual, the player must already know `minimum_wage_report`, `guest_worker_plan`, and the PPE ids.
4. **Payroll amount is not prefilled and partial payment is hard to express.** `pay_payroll` accepts an optional amount, but nothing in the UI reads the wages-payable figure into the form, and mutation schemas are description-filtered, so the amount field may not render at all; the handler then pays the full bill.
5. **PPE effect is invisible.** Stock quantity and hazard-factor composition are not shown anywhere; the player cannot see whether buying two respirators changes the injury roll versus one.
6. **Guided people chores are shallow.** `hire_worker`, `manage_workforce`, and `train_worker` are schema-less with no required args, so their Guided dialogs render no fields and submit default calls.
7. **No structured inbox.** Compliance output arrives as text/raw JSON in the inbox, with no table of filing, due day, status, and penalty.

## Recommended UX
- Add a **Compliance card** to Guided: filing list with due day, filed status, lateness penalty at risk, and a File button; PPE stock with a Buy control; payroll due with amount and Pay; injury notices.
- Prefill `filingId`, `ppeId`, and payroll amount from the card or from `get_labour_compliance_status`/`get_upcoming_obligations`.
- Make every deadline row actionable (chip or button to its enabling tool) in Guided and Manual.
- Show the PPE hazard-factor effect next to each PPE type so the purchase has visible consequences.
- Render compliance reads as a small table instead of inbox prose.
- Fix the empty schema-less Guided forms (hire/train/manage crew) or remove them from Guided until they have inputs.

## Priority
**P1** - the paperwork loop is fully supported by the engine but has no interface. The Compliance card plus actionable deadlines is the minimum viable slice.

## Acceptance script
1. Start Guided Farm; open the Deadline tab and find the minimum-wage filing. Confirm there is no button to file it.
2. Open Manual mode; run `get_labour_compliance_status` and read the inbox.
3. Search `file_labour_compliance`, type `filingId=minimum_wage_report`, submit; run `buy_ppe` with `ppeId=respirator, quantity=2`; run `pay_payroll`.
4. Advance a day and re-read the status: the filed record and PPE stock appear only in the inbox text.
5. Try the Guided "Hire a worker" and "Train a worker" dialogs: both render no fields.
6. Open `/ai` and launch a run; confirm there is no persona selector and no compliance-specific automation.

## Core dependencies (out of scope)
- No core tool is missing: `file_labour_compliance`, `buy_ppe`, `pay_payroll`, `get_labour_compliance_status`, `get_safety_status`, and `get_upcoming_obligations` all exist in `src/farmbench`.
- Known core issue from the scenario notes (not a frontend fix): F1 an unfiled filing is charged twice by `advanceLabourComplianceNight` and `payrollPenaltyNight` using different dedup markers.
