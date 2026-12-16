# Findings and fixes - `stockperson`, minskill 0.5

## STK-A1 - Stockperson has no work-order specialty mapping (Medium)

- Evidence: `SPECIALTY_FOR_OPERATION` (`src/farmbench/engine/scheduler/index.ts:248-268`) contains no stockperson entry; only chore/care mappings exist (`src/farmbench/engine/task-assignments.ts:447-470`; `src/farmbench/engine/workforce.ts:123`). Stock-handling machine/work-order operations therefore cannot bind a stockperson through the scheduler specialty gate.
- Fix: Either add the intended stock operations to `SPECIALTY_FOR_OPERATION` or publish in the tool description that stockperson work is chore-only.
- Positive regression: A stock-handling work order requiring the specialty binds only a stockperson.
- Negative regression: A non-stockperson is refused with the specific specialty code.

## STK-A2 - Prior STK-01 (Night duty settlement bypass) still unverified (Low)

- Evidence: The prompt records that Night duty rounds may bypass care-task cost and domain settlement; this source pass did not isolate the bypass in `src/farmbench/engine/workforce.ts:600-860`.
- Fix: Probe one Night feed duty against the care ledger and, if the cost is missing, route duty completion through the same care-task settlement as the day path.
- Positive regression: A Night feed duty debits the care cost once.
- Negative regression: A second Night tick does not double-debit.
