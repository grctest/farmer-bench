# Stage 7 - Profitability-floor probe

Try an unprofitable reference year; confirm no floor rejects it, and that publication is a script rather than a public tool.

## What the loop expects

No profitability floor should reject an unprofitable year; the `profitable` flag must still be honest.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`check-reference-year.ts:26`). |
| Reachable | Pass | Used at `check-reference-year.ts:160-175`. |
| Executed | Pass | Source trace. |
| Effective | Pass | The floor only rejects `profitable: true` with profit `< 1` and `profitable: false` with profit `>= 1`. It does not reject negative profit. All three committed seeds are unprofitable and the check still passes, per `lat.md/validity-evidence.md:11`. |
| Observable/recoverable | Pass | Messages distinguish "below published floor" from "underreports profitability". |
| Settled/durable | Pass | Read-only. |
| Repeatable/economical | Pass | Deterministic. |

## Per-stage trace

- Tool/schema: `reference:check` script.
- Registration/availability: `package.json`.
- Handler: `check-reference-year.ts`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: committed artifact.
- Observation/alert: console.
- Ledger/NAV: profit sign is checked against the boolean.

## Verdict

Fully functional as designed: no profitability floor. Publication is `scripts/release.ts#runReleaseWorkflow` (and `farmbench publish`), not `reference:check`. Note the naming risk: "PUBLISHED_PROFITABILITY_FLOOR" can be misread as a floor (F-03-04).
