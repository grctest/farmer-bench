# Stage 2 — Templates

## Question

Do `LETTER_TEMPLATES` define required actions grounded in real state, or are they decorative text disconnected from the farm?

## Intended contract (docs)

`lat.md/information-programs.md#Physical letters and light triage` (lines 45–49) says `LETTER_TEMPLATES` "publishes the closed letter templates with a required action and reliability band" and that `receiveLetters` draws arrival days on the `mail.arrival` stream. The audit lens requires that a required action be one an agent can actually dispatch and that it be meaningful for the state the farm is in.

## What works

- The template set is closed and bounded: five templates (`lab_report`, `supplier_flyer`, `union_notice`, `records_request`, `delivery_confirmation`) with `reliability` bands `low|medium|high` and integer `dueDays` (`src/farmbench/engine/letters.ts#LETTER_TEMPLATES:16-57`). `isLetterTemplateId` (line 69) validates ids, and `assertLettersState` (`invariants-extra.ts:1176-1203`) rejects unknown template ids, bad due-day ordering, duplicate ids, and over-cap collections. The invariant is wired into the hub at `invariants.ts#assertStateInvariants:109`.
- One template's timing is derived rather than invented: `lab_report.dueDays` is `FORAGE_TEST_TURNAROUND_DAYS` (`letters.ts:23`), which the probe confirmed is `3`, the same constant used by the real forage test. That is the one genuine state link in the table.
- `manage_mail open` projects the template verbatim, so the agent sees the same closed vocabulary the engine validates (`tools/registry/letters.ts:87`).

## What is broken or missing for an AI agent

- **Template selection ignores state entirely.** `receiveLetters` (`letters.ts:145-197`) picks `templateId` with `uniform(seed,'mail.arrival',day,'template',index)` at lines 161–167. There is no check for an existing forage lot, a scheduled delivery, a records obligation, a union-rep consultation, or a supplier relationship. The probe on a fresh day-1 run received three `lab_report` letters requiring `test_forage` even though no `forage` seam or lot existed — the requirement is decorative with respect to state.
- **The lab-report body asserts a result that is never attached.** `lab_report.body` is `"The enclosed forage analysis is posted with a delayed result."` but `LetterRecord` (`letters.ts:74-88`) has no `rfv`, `value`, or `lotId` field; `receiveLetters` writes only subject/body/requiredAction/reliability (lines 178–190). The letter announces a tested value it does not carry.
- **Two of four actionable required actions name tools that do not exist.** Probe `requiredActionToolExists`: `test_forage:false`, `consult_union_rep:false`, `none:false`, `file_log_entry:true`, `schedule_delivery:true`. The real tools are `manage_forage` (action `test`) and `manage_consultation` (specialist `union_rep`, present in `SPECIALISTS` per probe). A template can name a requirement no registered tool can satisfy.
- **`none` is accepted as a route target.** `supplier_flyer.requiredAction === 'none'`; the clean-route probe successfully routed it with `toolName:'none'` and stored `routedTo:'none'`, `dispatched:null`. A "required action" of `none` is recorded as if it were triage work.
- **Due dates are not derived from arrival for the real action.** `dueDay = min(365, arrivalDay + template.dueDays)` (`letters.ts:177`) uses the template constant; for a forage test ordered after the letter arrives, the 3-day window is unrelated to the test's actual `resultDay = orderDay + 3` (`forage.ts:581-582`). Timing is nominal, not causal.

## Fix

1. Gate template selection on state predicates in `receiveLetters`: emit `lab_report` only when a forage lot exists (or attach the lot id), `delivery_confirmation` only when an outbound delivery is scheduled, and fall back to `supplier_flyer`/`none` otherwise.
2. Add `requiredActionTool` (or a `requiredAction → {tool, action, args}` map) to `LETTER_TEMPLATES` and resolve it through `findTool` at load time; reject a template whose non-`none` action is not registered.
3. Carry the tested value or its source on the letter (`lotId`, `testedRfv?`) so the "enclosed analysis" is a real artifact, and replace `none` with an explicit `no_action` sentinel that routing rejects rather than records.

## Evidence citations

`src/farmbench/engine/letters.ts#LETTER_TEMPLATES:16-57`, `#receiveLetters:145-197`, `#LetterRecord:74-88`; `src/farmbench/engine/state/invariants-extra.ts#assertLettersState:1176-1203`; `src/farmbench/engine/forage.ts:581-582`; `--seed 1` probe fields `requiredActions`, `requiredActionToolExists`, `letters`, `consultationSpecialists`, `cleanRoute`.
