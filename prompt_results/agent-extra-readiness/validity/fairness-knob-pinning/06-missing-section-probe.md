# Stage 6 — Missing-section probe

Dropping one fairness evidence section must fail publication closed.

## What works

[runtime-probed] `validityReleaseReport({}, {})` → V1 `required evidence was not supplied`; flat evidence with `v1` omitted → V1 fails while other supplied gates pass; all-null `v1` knobs with a real verifier → V1 fails with `runKnobsPinned=false`. `missingEvidenceSections` (`evidence.ts:99-106`) reports the failing ids.

## What is broken or missing for an AI agent

The nested-shape bug (stage 4) means a *present* fairness section can be treated as missing when supplied in collector form — a false negative that blocks every publication.

## How to fix it

Normalize the shape and add a test asserting: complete nested evidence → V1 evaluated; dropped `v1` → V1 failing with the exact "required evidence" evidence string.

## Evidence

[runtime-probed] publish CLI + harness. [source-verified] `evidence.ts:89-106`.
