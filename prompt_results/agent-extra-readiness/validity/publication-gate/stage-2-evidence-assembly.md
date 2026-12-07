# Stage 2 - Evidence assembly

A fixed-seed season should produce the artifacts the gates consume, rather than the operator hand-authoring them.

## What the loop expects

`scripts/validity-gates.ts --collect` should merge deterministic evidence (exploits, dominance, security, coverage) with operator-supplied external evidence (`--base`), archives (`--archive`), calibration (`--calibration-evidence`) and a ranked count, then emit a collection artifact.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `--collect` documented in the CLI usage (`scripts/validity-gates.ts:50-91`). |
| Reachable | Pass | `runCollection` is dispatched from `main` (`scripts/validity-gates.ts:115-117`, `570-689`). |
| Executed | Pass | `collectAutomatedValidityEvidence` runs deterministic V6/V7/V9/V13 sections (`src/farmbench/validity/evidence.ts:414-462`). |
| Effective | Partial | V1-V5/V8 remain opt-in from `--base`; the release workflow passes no `--season-seed`, `--archive-dir` or ranked board, so the collection cannot be publishable in a clean environment. |
| Observable/recoverable | Pass | Output includes `report`, `verifierResults`, `missing`, `publishable` (`scripts/validity-gates.ts:669-681`). |
| Settled/durable | Partial | A collection artifact is written with `--out`, but `coveragePass: true` is hard-coded rather than derived (F-01-07). |
| Repeatable/economical | Pass | Deterministic harnesses, no model calls. |

## Per-stage trace

- Tool/schema: `bun run validity:gates -- --collect ...`.
- Registration/availability: wired in `package.json` (`validity:gates`).
- Handler: `runCollection` (`scripts/validity-gates.ts:570`).
- Engine mutation: none.
- Scheduler/Night caller: not involved.
- Persisted state/invariants: writes `dist/validity-evidence-collection.json` when `--out` is given.
- Observation/alert: `missing` lists failing gate ids (`src/farmbench/validity/evidence.ts:386-393`).
- Ledger/NAV: V5 consumes a supplied reference policy but is not recomputed here.

## Verdict

Partially functional. Deterministic evidence is genuinely collected; the externally-derived publication evidence needed to make the release publishable is not produced by the workflow itself (F-01-01), and one field is a constant (F-01-07).
