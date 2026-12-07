# Stage 1 - Orientation

The agent reads the validity docs and learns which gate ids exist, which are mandatory, and which require an independent verifier.

## What the loop expects

From `lat.md/validity.md#Publication gates` and `#Independent verifiers`: the agent should be able to discover the V1-V13 set, that V1/V3/V9/V13 fail closed without verifiers, and that V10-V12 are conditional.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `ValidityGateId` enumerates V1-V13 (`src/farmbench/validity/gates.ts:21-34`); `lat.md/validity.md` documents the set. |
| Reachable | Pass | Docs are in the workspace and `validityReleaseReport` is exported. |
| Executed | Pass | Read in this audit. |
| Effective | Pass | The agent can see which gates are mandatory (`MANDATORY_GATE_IDS`, `gates.ts:287-298`) and which are strict-only (`STRICT_RELEASE_GATE_IDS`, `gates.ts:301-315`). |
| Observable/recoverable | Pass | Gate results carry `id`, `name`, `pass`, `evidence` (`gates.ts:36-42`). |
| Settled/durable | Pass | Static source contract. |
| Repeatable/economical | Pass | No runtime cost to orient. |

## Per-stage trace

- Tool/schema: `farmbench validity|publish --evidence <json>` is the public surface (`src/farmbench/cli.ts:273-307`).
- Registration/availability: docs present under `lat.md/`.
- Handler: `main` dispatch in `src/farmbench/cli.ts`.
- Engine mutation: none (read/decide only).
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: `PublicationGateResult.reason` names failing gate ids (`src/farmbench/validity/publish-gate.ts:81-92`).
- Ledger/NAV: not applicable.

## Verdict

Fully functional. One documentation nit: `lat.md/validity.md:9` calls `GATE_NAMES` authoritative, but it is module-private (`src/farmbench/validity/gates.ts:270`), so an agent cannot import it (F-01-06, Low).
