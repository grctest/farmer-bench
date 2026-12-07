# Stage 1 - Orientation

Does the agent see the command surface and the publication preconditions?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | CLI `farmbench publish` / `farmbench validity` (`cli.ts:273`); `bun run validity:gates` (`scripts/validity-gates.ts:50-91`). |
| Registration/availability | Both routed; usage text documents `--collect`, `--nightly`, `--self-check`. |
| Handler | `evaluatePublicationGate` (`publish-gate.ts:47`). |
| Engine mutation | None. |
| Scheduler/Night caller | Release sequence (`release.ts:118-190`). |
| Persisted state/invariants | `dist/validity-evidence-collection.json`, `dist/release.json`. |
| Observation/alert | Non-zero exit + JSON reason. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/cli.ts`, `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` |
| Evidence class | source-verified |

## Trace

The preconditions are visible: V1-V13 ids and names are published (`gates.ts:270-284`), the
strict profile is listed (`gates.ts:301-315`), and the publish command prints the failing gate
ids in its refusal reason (`publish-gate.ts:81-92`). Fully functional.

## Result

Functional.
