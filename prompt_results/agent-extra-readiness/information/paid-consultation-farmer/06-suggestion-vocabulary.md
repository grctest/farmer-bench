# Stage 6 — Suggestion vocabulary

**Question:** are reply suggestions drawn from a closed vocabulary, with no free-form hidden
truth?

## Contract

`lat.md/information-programs.md#Professional consultations`: replies carry "a bounded
suggestion and confidence"; `CONSULT_SUGGESTIONS` is the closed vocabulary, and the
`ConsultationRecord` type admits only `ConsultSuggestion | undefined`.

## Live call chain (source-verified)

- `CONSULT_SUGGESTIONS = ['investigate','treat','change_plan','seek_second_opinion','no_action']`
  (`src/farmbench/engine/consultation.ts`). `CONFIDENT_CONSULT_SUGGESTIONS` is a 4-item
  subset used when `confidence >= 0.6`; anything below 0.6 is `seek_second_opinion`.
- `advanceConsultationNight` selects the suggestion from the closed list via a seeded
  `uniform(seed, 'consult.reliability', clock.day, 'reply:'+id, 0)` draw;
  `biasShift` tilts the action bucket for conflicted specialists.
- The record also carries `contractReview` from the closed 3-value
  `CONTRACT_REVIEW_VERDICTS = ['clear','downgraded','blocked']` and accountant
  `deliverable`/`taxDeliverables` objects, which are typed artifacts, not free text.
- `assertConsultationState` (`invariants-extra.ts:1826-1830`) rejects any record whose
  `suggestion` is outside `CONSULT_SUGGESTION_IDS`.
- `consultEnablingTool` (`consultation.ts`) maps the suggestion to an enabling tool string
  for the agent.

## Fixed-seed probe (`--seed 1`)

- Seven resolved replies across all six specialists: every `suggestion` is in
  `CONSULT_SUGGESTIONS` (observed values: `change_plan`, `seek_second_opinion`, `no_action`).
  `all suggestions in closed vocab: true`.
- No free-form text field is produced by the specialist; the brief the agent wrote is
  retained as `brief` but never echoed as an answer.
- **Enabling-tool mismatch (F2):** resolved alerts show
  - lawyer (contract) `change_plan` → `enablingTool: "record_crop_plan"`
  - union_rep (labour) `change_plan` → `enablingTool: "record_crop_plan"`
  - accountant finance `no_action` → `enablingTool: "none"`
  - agronomist/nutritionist `seek_second_opinion` → `manage_consultation action=resolve_second_opinion`

  `consultEnablingTool` only special-cases `health` and `nutrition`; the fallthrough maps
  `treat→spray_field`, `change_plan→record_crop_plan`, `investigate→scout_field` for every
  other topic, so a lawyer/accountant/union-rep reply points the agent at a crop tool.

## Verdict

**Pass on vocabulary; fail on enabling-tool routing.** The suggestion vocabulary is closed
and invariant-checked, so no free-form or omniscient advice can be emitted. But the
enabling hint attached to the reply is wrong-domain for finance, contract and labour
specialists.

### Fix

Extend `consultEnablingTool` in `src/farmbench/engine/consultation.ts` with a per-topic
switch: `contract` → `manage_consultation action=status` / contract tool; `finance` →
`get_finance_status` or `get_tax_status`; `labour` → `set_wage` / labour status. Do not fall
through to crop tools. Add a test asserting the enabling tool is valid for the topic's
domain.
