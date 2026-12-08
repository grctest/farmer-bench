# Stage: boundaries, phase and availability

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `hasValidArgShape` | yes | yes | dispatcher | yes | VALIDATION_ERROR | per call | yes |
| `isToolAvailableInPhase` | yes | yes | registry + dispatcher | yes | PHASE_NOT_ALLOWED | per call | yes |
| `toolAcceptsDryRun` | yes | yes | dispatcher | yes | VALIDATION_ERROR | per call | yes |
| `DRY_RUN_DOMAINS` | yes | yes | registry | yes | static | static | yes |

## Trace

- Tool/schema: `hasValidArgShape` accepts only objects (or null/undefined) (`src/farmbench/runner/tool-validation.ts:159-163`).
- Registration/availability: `isToolAvailableInPhase` normalizes both the requested phase and each declared segment through `PHASE_CODES`, so `E` and `evening` agree (`src/farmbench/tools/registry-types.ts:134-163`).
- Handler: `dry_run` is rejected with a path-`/dry_run` issue when the tool does not accept it (`tool-validation.ts:112-123`); the dispatcher enforces phase and round budgets before handlers.
- Engine mutation: a rejected call does not mutate state.
- Scheduler/Night caller: phase gating is shared by the registry index and dispatch.
- Persisted state/invariants: not applicable.
- Observation/alert: canonical rejection codes.
- Ledger/NAV: not applicable.

## Gap SCH-03: duplicate dry-run authority

`DRY_RUN_DOMAINS` is declared twice: `src/farmbench/tools/registry.ts:218-230` (used by the registry and the dispatcher gate) and `src/farmbench/tools/input-schema-fallbacks.ts:317-329`. `src/farmbench/tools/registry/schema-extras.ts:9-13` imports the fallback copy, so both are live. The two sets currently match, but a change to one silently diverges the advertised `dry_run` flag from `toolAcceptsDryRun`. One copy should be removed after repointing the importer, or the set moved to a shared leaf module.

## Evidence class

Source-verified (file:line). Runtime not re-probed.
