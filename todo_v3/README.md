# FarmBench Programming Todo v3

This folder converts every finding in `code_audit_v3/` into verified,
implementation-ready programming guidance. It is not a copy of the audit: each
finding was re-checked against the current `src/` code, assigned a verification
status, and expanded into concrete steps, tests, and acceptance criteria.

## What is in this folder

| File                                                                     | Purpose                                                                |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| [verification.md](./verification.md)                                     | Double-check matrix for all 85 findings, with corrections and evidence |
| [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md)                   | What was implemented in this pass, tests run, and what remains         |
| [00-roadmap.md](./00-roadmap.md)                                         | Dependency-ordered work packages and status                            |
| [01-benchmark-todo.md](./01-benchmark-todo.md)                           | B-01 through B-15                                                      |
| [02-tool-interface-todo.md](./02-tool-interface-todo.md)                 | Tool schemas, observability, dry-run, result codes                     |
| [03-persistence-provenance-todo.md](./03-persistence-provenance-todo.md) | Run storage, score cards, seals, archives, transcripts                 |
| [04-statistics-validity-todo.md](./04-statistics-validity-todo.md)       | Seeds, ranking, gates, calibration, performance evidence               |
| [05-execution-error-todo.md](./05-execution-error-todo.md)               | Execution-path unification, failure containment, robustness            |
| [06-performance-todo.md](./06-performance-todo.md)                       | PF-01 through PF-15                                                    |
| [07-maintainability-todo.md](./07-maintainability-todo.md)               | CS-01 through CS-10 and BP-02 through BP-13                            |
| [08-integration-todo.md](./08-integration-todo.md)                       | INT-01 through INT-15 wiring map                                       |

## Verification statuses

| Status                      | Meaning                                                                                                                                      |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Confirmed**               | Source code clearly proves the finding.                                                                                                      |
| **Confirmed (latent)**      | The code path is real but is not reached until another missing integration is wired (for example, persistence before full snapshots matter). |
| **Confirmed (conditional)** | The risk exists under a state or external-API condition that must be covered by a test.                                                      |
| **Corrected**               | The audit's description or quantity needed adjustment; this folder records the verified version.                                             |
| **Design**                  | A justified structural/quality judgment rather than a single defective line.                                                                 |

All findings are **source-verified**. No dynamic benchmark run or provider call
was performed while producing this guidance. Every work item therefore includes
the tests that must be added when the change is implemented.

## Working rules

1. **Do not delete unwired functionality.** Wire it, or leave it behind an
   explicit compatibility path with a test proving it is intentional.
2. **One source of truth per concept.** Tool status, run-mode vocabulary,
   calendar constants, and system assembly should each have one owner.
3. **Persistence before statistics.** A score that cannot be reconstructed
   from artifacts is not publishable.
4. **Fail closed on evidence.** Harness errors, corrupt artifacts, and
   provenance mismatches must be visible and non-rankable, not silently
   converted into gameplay outcomes.
5. **Add the contract test before or with the refactor.** Each work item lists
   the test that would have caught the issue.
6. **Preserve comparability.** Any change to state shape, scoring, prompts,
   tool schemas, or persistence must record its comparability impact and use
   the existing golden-update process.

## Suggested execution order

```text
Phase 0  Measurement integrity
         B-01/B-05/B-06, INT-01/INT-02/INT-03, B-02/B-03, B-04/B-10/B-11,
         B-07/EH-01, INT-05/INT-06, PF-04, PF-10

Phase 1  Reproducible season evidence
         INT-04/INT-08/INT-13/INT-14, B-08/B-09/B-12/B-15,
         INT-07/INT-09/INT-11/INT-12, PF-01/PF-05/PF-08

Phase 2  Reliability and efficiency
         PF-02/PF-03/PF-06/PF-07/PF-09/PF-11/PF-12/PF-14/PF-15,
         EH-02..EH-17, B-13/B-14

Phase 3  Maintainability
         CS-01..CS-10, BP-02..BP-13, remaining duplication and barrel cleanup
```

Use [00-roadmap.md](./00-roadmap.md) for the full dependency graph and gates.
