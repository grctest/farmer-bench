# Stage 4 - Diversity

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Not functional as a lever.** The diversity index is computed and exposed as an advisory, but no settlement, quality, yield or penalty path consumes it. Monoculture, multi-field diversity and zone diversity differ only in the readout.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | advisory readout | - | `rotationDiversityAdvisory` | none | - | reads history | distinctCrops, diversityIndex | - | `src/farmbench/engine/field-history.ts:231-251` | source-verified |
| Computed | index | - | `rotationDiversityIndex` | none | - | - | - | - | `field-history.ts:218-229` | source-verified |
| Consumer search | all callers | - | - | - | - | - | - | - | only `field-history.ts:243` and a lens label at `runner/lifecycle-drivers-environmental.ts:1746` | source-verified |
| Absent | quality/yield path | - | - | - | - | - | - | - | no reference in `crop-quality.ts`, `yield.ts` or `agronomy.ts` | source-verified |
| Absent | zone path | - | - | - | - | - | - | - | no zone diversity consumer | source-verified |

## Trace

- `rotationDiversityIndex` is `(distinct - 1) / max(1, seasons - 1)`, clamped 0..1, returning the optional empty value for no history (`field-history.ts:218-229`).
- `rotationDiversityAdvisory` wraps it for display (`field-history.ts:231-251`).
- A search of `src/farmbench` finds no settlement caller: the only other mention is a counterfactual lens label (`lifecycle-drivers-environmental.ts:1746`).
- Monoculture (index 0), multi-field diversity (per-field index still based on that field's own history) and zone diversity (the index ignores zone series entirely) therefore differ only in prose.

## Findings

- **RP-02 (High).** The persona's central "maximise diversity" objective has no engine consequence. Fix: feed diversity into `rotationAcceptance`'s penalty or into `refinedRotationQualityFactor`, or add a diversity NAV/quality bucket with a published calibration.
- **RP-07 (Low).** The index is per-field only; zone-level diversity is not even computed, so a zoned rotation plan cannot be graded.
