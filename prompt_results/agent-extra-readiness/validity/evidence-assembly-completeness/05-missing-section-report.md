# Stage 5 — Missing-section report

Intent: does `missingEvidenceSections` return the specific gate ids that failed?

## Source trace (source-verified)

`evidence.ts#missingEvidenceSections:90-97` — `validityReleaseReport(...).results.filter(!pass).map(id)`. It therefore returns every failing gate id, including a present-but-invalid section (e.g. V2 with empty outcomes), not strictly absent sections.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Returns specific ids for absent sections | runtime-probed | `missingEvidenceSections(buildValidityEvidence({outcomes:[]}))` → `["V1".."V9"]`. |
| Returns ids for present-but-failing sections | runtime-probed | auto evidence → `["V1","V2","V3","V4","V5","V8"]` (V2 present via empty outcomes but fails `evaluateOutcomes:363` `outcomes.length > 0`). |
| Consumed by a blocking decision | source-verified (negative) | No caller in `src/`/`scripts/`; `scripts/validity-gates.ts#runCollection:383-385` recomputes its own `missing` from `report.results`, not via the helper. |

## Works / broken
The report content is correct. It is not the authority behind the `missing` array in `--collect`; the script duplicates the logic. Two vocabularies can drift.

## Fix
Have `runCollection` call `missingEvidenceSections(evidence, production.verifiers)` instead of re-deriving the array; add a note in `lat.md/validity-evidence.md` that "missing" includes present-but-failing sections.
