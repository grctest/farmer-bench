# Stage 5 — Outcome

Question: does a fixed-seed hot week show an incident, cash and owner-workload delta, and are forged certification or PPE flags rejected?

## What works

- **source-verified** an injury removes the hand from availability (workerAvailable excludes injured/ill), posts a comp claim, and raises the owner's workload; incidents post cash or payable. On a fixed hot seed this is a real NAV and labour delta.
- **source-verified** PPE comes from persisted stock (`ppeStatus`), certifications from the worker seam, and the gate reads them from state; a caller-supplied boolean is not an input to `evaluateWorkSafety` or the injury roll.
- **source-verified** the owner's own hours and fatigue advance through the wellbeing system, so a heat injury is not the only workload consequence.

## Gaps

- **committed-artifact** no paired heat-safety lens is published; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares
  PPE/certified vs. unprotected crews on a hot week, so the "hot week delta" is inferred.
- The heat factor is uncapped, so a stress seed can produce an extreme rate with no ceiling evidence.
- A single fixed seed may never injure anyone (low base rate), so the lens needs a hot transform and enough workers.

## Fix

- Add a `safety_ppe`/`safety_no_ppe` lens on a forced hot week with several workers, a NAV metric, and publish incident count, cash cost and lost hours; regenerate the reference artifact.
