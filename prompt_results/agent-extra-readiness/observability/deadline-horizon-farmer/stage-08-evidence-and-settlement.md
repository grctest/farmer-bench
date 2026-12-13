# Stage 8 - Evidence and settlement

## Contract

Does a fixed-seed 365-day year produce observable evidence that every deadline
arrives in time, or is the mechanic cosmetic?

## What works (source-verified)

- Deadlines are persisted-settlement inputs and are declared as such:
  `settlementBasis.persistedIds` is the published deadline id list
  (`observe.ts:3612-3614,3978-3984`), while projections are separately labelled
  and the builder throws on id overlap (`observe.ts:3626-3633`).
- Named deadlines with advisory/projection namespaces are filtered out before
  return (`observe-alerts.ts:512-550`), so a forecast id cannot enter the
  settlement basis.
- Deadline-related tests exist: `tests/unit/final-cross-observation.test.ts`,
  `tests/unit/w3-observation.test.ts`,
  `tests/unit/entity-readiness/workers-landlord.test.ts`,
  `tests/unit/entity-readiness/contractors-certification-auditor.test.ts`,
  `tests/unit/entity-readiness/equipment-second-grain-truck.test.ts` and
  `tests/programs-authority.test.ts` reference `namedDeadlines`,
  `upcomingObligationItems` or `NEAR_TERM_DEADLINE_DAYS`.

## What is broken or missing

- No test asserts the overdue-exclusion bug (D-02), the year disagreement
  (D-03), or the missing enabling tools (D-01).
- A fixed-seed 365-day run was **not re-probed** (batch rules), so there is no
  runtime receipt that each deadline appears early enough to act; the source
  trace is the evidence.

## Evidence

| Claim | Source |
| --- | --- |
| Settlement basis declaration | `observe.ts:3612-3614,3978-3984` |
| Projection filter | `observe-alerts.ts:512-550` |
| Test references | searches under `tests/unit` and `tests/programs-authority.test.ts` |

Runtime evidence: **not re-probed**; see `verification.md`.
