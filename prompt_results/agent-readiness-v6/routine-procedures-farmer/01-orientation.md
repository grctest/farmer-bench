# Stage 1 — Orientation

Verdict: **Partially functional**. Welfare score (incl. `procedureScore`),
observation procedure slice, and herd detail expose effects, but procedure
history, species eligibility, operator qualifications, the action names
themselves, and complication follow-ups are not discoverable from any read surface.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `get_welfare_report` (herdId?) | animal-care order 91, phase `*` | `herdWelfare`/`farmWelfare` spread | none | n/a | `herd.procedures` via score only | `procedureScore` in report; **no records list** | none | `tools/registry/animal-care.ts:803-843`; `engine/livestock-welfare.ts:198,223` | Partial |
| `get_observation` procedure slice | observe `*` | `buildObservation` | none | per-round rebuild | procedures via score/multiplier | per-herd `{procedureScore, procedureSaleMultiplier}` only | none | `engine/observe.ts:515-527` | Partial |
| `get_herd_status` (`inspect`) | foundation 130 `*` / manage order 81 | `herdStatus` / raw herd return | none | n/a | full herd incl. `procedures[]` on inspect | treatments, care; procedures only inside raw herd dump | none | `foundation.ts:1006-1050`; `registry-livestock.ts:240-277` | Partial (buried) |
| `manage_livestock` description + `MANAGE_LIVESTOCK_ACTIONS` | order 81 `M/A/E` | — | — | — | — | **omits** dehorn/castrate/tag_id/hoof_trim/dental/pen_cleaning | — | `tools/livestock/livestock.ts:91`; `registry-livestock.ts:3258-3289` | Partial — RP-G1 |

## Trace

- `herdWelfare` computes `procedureScore = husbandryProcedureScore(herd.procedures, clock.day)`
  (`livestock-welfare.ts:198`) and publishes it (223); `get_welfare_report`
  spreads the report (animal-care:822) — score visible, **records not**:
  no endpoint returns procedure history, cost table, species eligibility, or
  `followUpDueDay` (grep: only write site `routine-husbandry.ts:296`, stage 4).
- `manage_livestock action=inspect` returns the raw herd object
  (`registry-livestock.ts:272-276`), so `procedures[]` is technically visible
  there — but nothing names the routine actions: the tool description
  (`livestock.ts:91`) and exported `MANAGE_LIVESTOCK_ACTIONS` (3258-3289,
  no in-tree importer found by grep) list neither the five procedures nor
  `pen_cleaning`. An agent must guess exact strings (`tag_id`, not `tag`).
- Species-husbandry alert points at a phantom: `species-husbandry.ts:684`
  `enablingTool: 'manage_livestock action=pen_cleaning'`, but
  `HUSBANDRY_ACTION_HANDLERS` has no `pen_cleaning` key
  (`registry-livestock-husbandry.ts:1555-1576`) — dispatch falls through to
  `VALIDATION_ERROR` (`registry-livestock.ts:401`). The live pen-cleaning
  door is `husbandry_task task=pen_cleaning` (care task, stage 3 note).
- Operator qualifications are not published on any routine read:
  `routineOperatorSkill`/`routineProcedureQualified` are engine-only
  (stage 2); workforce reads exist (`manage_workforce` status paths) but no
  procedure surface joins them.

## Gates

Exposed: Partial (reads live; action discoverability fails). Reachable ✓.
Observable: Partial (scores yes; history/eligibility/qualifications/follow-ups no).
