# Stage 3 - Artifact read

Trace `scripts/reference-year-common.ts#readReferenceArtifact`. Is the committed artifact parsed and validated rather than trusted?

## What the loop expects

The artifact should be parsed and shape-validated before use.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `readReferenceArtifact` exported (`scripts/reference-year-common.ts:62`). |
| Reachable | Pass | Called at `scripts/check-reference-year.ts:115`. |
| Executed | Pass | Source trace. |
| Effective | Partial | It only does `JSON.parse(readFileSync(...))` and casts to `Record<string, unknown>` (`reference-year-common.ts:62-67`). No schema, no field-type validation. Downstream code does ad-hoc checks (`check-reference-year.ts:142-153`, `262-291`, `332-338`), but a malformed numeric field is only caught when compared. |
| Observable/recoverable | Pass | A JSON parse error throws with the file path context from the caller; shape problems surface as drift messages. |
| Settled/durable | Pass | Reads a committed file. |
| Repeatable/economical | Pass | Cheap. |

## Per-stage trace

- Tool/schema: `readReferenceArtifact(): Record<string, unknown>`.
- Registration/availability: `reference-year-common.ts`.
- Handler: `check-reference-year.ts` top level.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: reads `docs/reference/scripted-year-baseline.json`.
- Observation/alert: drift messages.
- Ledger/NAV: fields extracted with `as` casts.

## Verdict

Partially functional. Parsing happens; validation is delegated to scattered ad-hoc checks, and the function's return type hides that (F-03-01).
