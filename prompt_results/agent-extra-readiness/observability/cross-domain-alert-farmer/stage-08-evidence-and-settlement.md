# Stage 8 - Evidence and settlement

## Contract

Does a fixed-seed 365-day year produce observable evidence that alert ordering
and uniqueness hold, or is the mechanic cosmetic?

## What works (source-verified)

- The ordering comparator is total and deterministic
  (`observe-alerts.ts:4065-4087`), so ordering is replayable.
- Alerts are advisory records: they do not post cash or settle anything by
  themselves (`engine/observe.ts:1692-1728` has no settlement fields beyond
  disclosure metadata); actions settle through the tools they name.
- Alert tests exist (`tests/observation-alerts.test.ts`, and
  `tests/unit/runner/agent-i-observability.test.ts` references the readiness/
  observability helpers). They were not executed in this batch.

## What is broken or missing

- No test asserts fan-in id uniqueness or that a zone `critical` outranks other
  `high` alerts, because the severity type cannot express it (A-02). No test
  pins the unvalidated tool inference (A-03).
- A fixed-seed 365-day run was **not re-probed** (batch rules), so there is no
  runtime receipt; the source trace is the evidence.

## Evidence

| Claim | Source |
| --- | --- |
| Deterministic ordering | `observe-alerts.ts:4065-4087` |
| Advisory-only alerts | `observe.ts:1692-1728` |
| Alert tests exist | `tests/observation-alerts.test.ts`; `tests/unit/runner/agent-i-observability.test.ts` |

Runtime evidence: **not re-probed**; see `verification.md`.
