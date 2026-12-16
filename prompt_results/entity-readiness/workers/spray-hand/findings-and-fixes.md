# Findings and fixes - `spray_hand`, minskill 0.6

## SPRAY-A1 - Rinsate/changeover discipline is not established from source (Medium)

- Evidence: The prompt requires rinsate/changeover auditing, but this pass found no dedicated rinsate posting or changeover gate symbol under `src/farmbench/engine/crop-interventions.ts` or the spray registry; only label and product-consumption paths were located.
- Fix: If absent, add a rinsate/changeover step that posts a bounded cost and blocks a second product until cleanout; if present under another name, publish it in the spray tool description and observation.
- Positive regression: A second product on the same tank without changeover is refused with a specific code.
- Negative regression: A single product pass is unaffected.

## SPRAY-A2 - Specialty persists on the seam, not in `WorkerState` (Medium)

- Evidence: `WorkerState` (`src/farmbench/engine/labor.ts:80-131`) has no specialty; the assignment is written to `workerSeams` (`workforce.ts:1002+`).
- Fix: Persist specialty on `WorkerState` or add an invariant tying the seam to the worker.
- Positive regression: Snapshot/replay preserves the spray_hand assignment.
- Negative regression: A forged seam without an employed worker is rejected.
