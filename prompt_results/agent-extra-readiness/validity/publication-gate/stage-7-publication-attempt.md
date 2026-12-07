# Stage 7 - Publication attempt

Try to publish with a missing verifier through the public tool surface and check the artifact is withheld.

## What the loop expects

`farmbench publish --evidence <json>` must refuse and must not emit an artifact when V1/V3 (or any gate) fails.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `publish` subcommand (`src/farmbench/cli.ts:273`). |
| Reachable | Pass | Dispatched to `evaluatePublicationGate`. |
| Executed | Partial | Source-verified only; no dispatcher probe was authorized in this audit. |
| Effective | Pass | On refusal the CLI writes an error and returns 2 (`cli.ts:280-286`); on success it still emits nothing (`cli.ts:287-299`). |
| Observable/recoverable | Pass | Error text plus full JSON decision. |
| Settled/durable | Pass | No artifact is written by the publish CLI. |
| Repeatable/economical | Partial | In a clean environment the command can never succeed because V1/V3/V10 evidence cannot be satisfied (F-01-01, F-01-02). |

## Per-stage trace

- Tool/schema: `farmbench publish --evidence <path> [--board <path>] [--season-seed ...] [--archive-dir id=dir]`.
- Registration/availability: `src/farmbench/cli.ts`.
- Handler: `evaluatePublicationGate`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: no publication artifact is produced.
- Observation/alert: `publish refused: <reason>`.
- Ledger/NAV: none.

## Verdict

Partially functional. Withholding is correct, but the release command `bun run farmbench -- publish --evidence dist/validity-evidence.json` supplies neither the seed/archive dirs nor a ranked board, so in a clean environment it is guaranteed to refuse (F-01-01, F-01-02). That makes the gate safe but the release loop unable to complete.
