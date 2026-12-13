# Reference-year honesty - fresh audit

- Prompt: `prompts/extra-prompts/validity/03-reference-year-honesty-farmer.md`
- Output: `prompt_results/agent-extra-readiness/validity/reference-year-honesty/`
- Evidence mode: **source-verified + committed-artifact**. Per the re-run rules no app, dispatcher probe, full suite or live provider was run; runtime behaviour is "not re-probed".

## Verdict

The drift check is honest for the fields it compares: a fresh dispatcher run recomputes `finalHash`, `outcome`, opening/terminal NAV, profit and harvested-lot counts for seeds 1-3, and mismatched numeric fields fail even when the `profitable` boolean is consistent. The suspected "boolean-only" seam is **not present**. There is deliberately no profitability floor on being unprofitable - all three committed seeds are unprofitable and pass - only a floor on claiming `profitable: true` with profit below one cent (and the reverse under-report).

The gaps are coverage and wiring: the reference-year check does not emit the V5 `ReferencePolicyEvidence` that the mandatory publication gate consumes (V5 still trusts a caller-supplied `viable` boolean); artifact metadata and several recorded scenario fields are never compared; the published mechanic bands are never enforced; and the harvested-lot field is a constant zero in the committed artifact.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 4 |

## Documents

| Document | Prompt stage | Purpose |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1 | Artifact fields that must be recomputed |
| [02-reference-run.md](02-reference-run.md) | 2 | `scripts/reference-year.ts` generation |
| [03-artifact-read.md](03-artifact-read.md) | 3 | `readReferenceArtifact` validation |
| [04-independent-recompute.md](04-independent-recompute.md) | 4 | `computeReferenceAttempts` from the seed |
| [05-drift-check.md](05-drift-check.md) | 5 | Exactly which fields are compared |
| [06-boolean-only-probe.md](06-boolean-only-probe.md) | 6 | Mismatched numbers with a consistent boolean |
| [07-profitability-floor-probe.md](07-profitability-floor-probe.md) | 7 | Unprofitable year and the floor semantics |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 8 | Is the pass/fail observable and gating |
| [findings-and-fixes.md](findings-and-fixes.md) | - | Severity-ranked findings with exact fixes |

## Technical vs economic result

- Technical: the recomputation and drift comparison are real and gating; the V5 gate is not fed by them.
- Economic: the reference year is unprofitable by design and no profitability floor rejects it; this is benchmark-instrument machinery, not a farm-economy conclusion.
