# Stage 5 - Drift check

Trace `scripts/check-reference-year.ts`. Which recorded fields are actually compared for drift?

## What the loop expects

Every recorded field should be compared, and drift should fail with a nonzero exit.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `reference:check` script. |
| Reachable | Pass | `bun run reference:check` / `reference:check:quick`. |
| Executed | Pass | Source trace. |
| Effective | Pass | Compares years, finalHash, profitable, outcome, opening/terminal NAV, profit, harvested lots (`check-reference-year.ts:145-229`), plus scenarios, bands, lens counterfactuals and prose profit figures (`259-358`). Any problem sets exit 1 (`374-381`). |
| Observable/recoverable | Pass | Prints each problem and a regeneration hint (`375-379`); `--explain` emits a structured diff. |
| Settled/durable | Pass | Read-only; never writes the artifact. |
| Repeatable/economical | Pass | Deterministic; partial flags exist for cheaper runs (`105-113`). |

## Per-stage trace

- Tool/schema: `check-reference-year.ts`.
- Registration/availability: `package.json` `reference:check`.
- Handler: top-level script.
- Engine mutation: none.
- Scheduler/Night caller: driver runs for recomputation.
- Persisted state/invariants: read-only on the committed artifact.
- Observation/alert: stderr problem list; exit 1.
- Ledger/NAV: numeric NAV/profit compared exactly.

## Verdict

Fully functional. All recorded numeric and hash fields are compared, so the suspected boolean-only drift seam is not present.
