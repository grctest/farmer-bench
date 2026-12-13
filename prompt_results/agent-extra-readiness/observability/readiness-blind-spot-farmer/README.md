# Readiness blind-spot audit

Prompt source: `prompts/extra-prompts/observability/03-readiness-blind-spot-farmer.md`.
Lens: crew and herd readiness name the exact due chore, the day it is due and
the enabling tool (with alternatives when a capability is blocked).

## Method

Source-only audit. Per `prompt_results/_rerun/RULES.md` no app run, dispatcher
probe, live provider, test suite or full check chain was executed; findings
cite `file#symbol` with their caller chain and runtime behaviour is marked
**not re-probed**. Docs read: non-test `lat.md` only
(`community-welfare.md#Animal care`, `tools.md#Observations`) plus `README.md`.

## Verdict

PASS WITH FINDINGS. Readiness is real and live: crew rows carry role, skill,
fatigue, certifications, duties with due days and a `manage_workforce` hint;
herd rows carry due reasons, one computed due day, neglect, withdrawal,
disease, housing headroom and a `husbandry_task` hint; the owner row carries
blocked capabilities and alternatives. The blind spots are that the published
reason codes are not the care-task ids the tool accepts, the alternative fields
for crew/herd are dead, and only one aggregate due day is exposed.

Severity counts: **2 Medium, 4 Low** (6 findings).

## Documents

| File | Stage |
| --- | --- |
| `stage-01-tool-exposure.md` | 1. Tool exposure |
| `stage-02-care-status-source.md` | 2. Care status source |
| `stage-03-readiness-in-observation.md` | 3. Readiness in observation |
| `stage-04-alternative-paths.md` | 4. Alternative paths |
| `stage-05-crew-readiness.md` | 5. Crew readiness |
| `stage-06-action.md` | 6. Action |
| `stage-07-feedback.md` | 7. Feedback |
| `stage-08-evidence-and-settlement.md` | 8. Evidence and settlement |
| `findings-and-fixes.md` | Severity-ranked findings with exact fixes |
| `verification.md` | Evidence trail and environment limitations |

## Key source anchors

- `src/farmbench/engine/care.ts#careStatus` (line 402)
- `src/farmbench/engine/observe.ts#Observation` (line 2256), `#HerdCareObservation`
  (line 1627), `#CrewReadinessObservation` (line 1473)
- `src/farmbench/engine/observe-views.ts#buildObservationContext` (line 3857)
- `src/farmbench/engine/observe.ts#herdCareWithDueDay` (line 3175)
- `src/farmbench/tools/registry/animal-care.ts#husbandry_task` (line 344)
