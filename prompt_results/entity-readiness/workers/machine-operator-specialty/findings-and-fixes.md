# Findings and fixes - `machine_operator`, minskill 0.6

## MOP-A1 - Prompt cites a non-existent American-spelling module (Low)

- Evidence: `src/farmbench/engine/labor-management.ts` does not exist; the live hiring authority is the British-spelling `src/farmbench/engine/labour-management.ts` (verified `ls` failure/success).
- Fix: Correct the citation in the prompt/lat docs and keep the old spelling visible as a drift note (as the prompt itself requests).
- Positive regression: Citation check resolves every file in the prompt.
- Negative regression: n/a (documentation only).

## MOP-A2 - Specialty is stored on the seam, not `WorkerState` (Medium)

- Evidence: `WorkerState` (`src/farmbench/engine/labor.ts:80-131`) has no specialty field; `setWorkerSpecialty` writes `workerSeams` (`src/farmbench/engine/workforce.ts:1002+`).
- Fix: Persist specialty on `WorkerState` or add an invariant tying the seam to the worker.
- Positive regression: Snapshot/replay preserves machine_operator.
- Negative regression: A forged seam without an employed worker is rejected.

## MOP-A3 - No machine_operator wage band (Low)

- Evidence: The labour catalog defines machinery/field/livestock/logistics bands only (`src/farmbench/catalog/data/labour/labour.json`); `machinery` is the closest band, resolved by skill, not specialty.
- Fix: Document the machinery band as the pay authority for machine_operator (or add an explicit mapping).
- Positive regression: Hiring a machine operator resolves the machinery band.
- Negative regression: A specialty assignment does not change the wage.
