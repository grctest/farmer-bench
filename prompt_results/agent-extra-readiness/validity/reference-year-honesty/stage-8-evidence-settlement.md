# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce an observable pass/fail from the drift check, or is recomputation cosmetic?

## What the loop expects

Seed-42, standard diversified farm, 365 days should produce a run whose fields can be compared with the committed artifact.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `reference:check` exists and is wired. |
| Reachable | Pass | `bun run reference:check`. |
| Executed | Not verified | No runtime probe authorized; no season run. |
| Effective | Partial | Source shows a real exit code, but the verdict is not recorded into the validity artifact or `dist/release.json` (F-03-03). |
| Observable/recoverable | Pass | Console + exit code. |
| Settled/durable | Partial | Console-only; the release JSON validity block does not include it (`scripts/release.ts:497-506`). |
| Repeatable/economical | Not verified | Cost of three full years not measured. |

## Per-stage trace

- Tool/schema: reference-year artifact + check script.
- Registration/availability: `package.json`.
- Handler: `check-reference-year.ts`.
- Engine mutation: none.
- Scheduler/Night caller: season driver during recompute.
- Persisted state/invariants: read-only.
- Observation/alert: console output.
- Ledger/NAV: compared fields.

## Verdict

Not verifiable for the season itself. Source-verified: the check is a real pass/fail, but only as a release command step, not as a publication-gate input.
