# Stage 7 - Publication attempt

Try to publish incomplete fairness evidence through the public surface. Is it withheld?

## What the loop expects

`farmbench publish --evidence <json>` must refuse when a mandatory fairness section is missing or a knob is null.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `publish` command (`src/farmbench/cli.ts:273-307`). |
| Reachable | Pass | Dispatches to `evaluatePublicationGate`. |
| Executed | Partial | Source-verified only; no dispatcher probe authorized. |
| Effective | Partial | Missing v1 or null knobs → V1 fails → `report.publishable` false → `allowed` false (`publish-gate.ts:76-80`). Missing V12 alone does **not** block in the default profile. |
| Observable/recoverable | Pass | `publish refused: <reason>`.
| Settled/durable | Pass | No artifact emitted (`cli.ts:287-299`). |
| Repeatable/economical | Partial | Same release-wiring limits as the publication-gate audit (no seed/archive/board in the release command). |

## Per-stage trace

- Tool/schema: `farmbench publish --evidence`.
- Registration/availability: `cli.ts`.
- Handler: `evaluatePublicationGate`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: no artifact.
- Observation/alert: JSON decision.
- Ledger/NAV: none.

## Verdict

Partially functional. Incomplete fairness evidence for V1 is withheld; a missing V12 is not, in the default profile (F-02-02).
