# Stage 8 - Evidence and settlement

## Contract

Does a fixed-seed 365-day year produce observable evidence that readiness
drives correct chores, or is the mechanic cosmetic?

## What works (source-verified)

- Source-level test coverage exists for readiness:
  `tests/unit/w3-observation.test.ts`, the worker entity-readiness files
  (`tests/unit/entity-readiness/workers-*.test.ts`),
  `tests/unit/tools/wave-c-crew.test.ts`,
  `tests/unit/engine/enh-slice-12.test.ts`,
  `tests/unit/engine/p0-observation-pipeline.test.ts` and
  `tests/ration-copper-safety.test.ts` all reference `herdCare`/crew
  readiness shapes.
- Readiness is a read projection: it posts no cash and changes no settlement
  by itself. The chore's cash effect settles through `husbandry_task`'s
  `payCost` and the care ledger (`animal-care.ts:566-583`;
  `care.ts:517-594`).
- `MAX_CARE_TASK_RECORDS` bounds the ledger, so a long season cannot grow it
  without bound (`care.ts:169`).

## What is broken or missing

- No test can assert blocked-capability alternatives because the fields are
  never populated (R-02); none asserts the reason-to-task mapping (R-01), the
  per-reason due day (R-03), or the double-payment path (R-07).
- A fixed-seed 365-day run was **not re-probed** (batch rules), so there is no
  runtime receipt that readiness drives correct chores across a season; the
  source trace is the evidence.

## Evidence

| Claim | Source |
| --- | --- |
| Readiness tests exist | searches under `tests/unit` listed above |
| Read-only projection | `observe.ts:3921-3930`; `animal-care.ts:566-583` |
| Bounded ledger | `care.ts:169,517-594` |
| Untested gaps | R-01/R-02/R-03/R-07 findings |

Runtime evidence: **not re-probed**; see `verification.md`.
