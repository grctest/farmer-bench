# Stage: hub gate and foundation/org hierarchy

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `assertStateInvariants` hub | yes | yes | source-verified callers | yes for most domains | TypeError message | per tick/snapshot | yes |
| `assertOrgHierarchy` | yes | yes | via `assertDelegationState` | yes | TypeError | per tick | yes |
| `assertDomainCapabilities` | yes | yes | facade start/restore | yes | bare `Error` | per run boundary | yes |

## Trace

- Tool/schema: no dedicated tool; the gate is internal. It runs from `runTick` (`src/farmbench/engine/tick.ts:116-118`), the dispatcher after mutating calls (`src/farmbench/runner/dispatcher.ts:1518-1534`), the facade (`src/farmbench/engine/facade.ts:218-220`, `278-280`, `337-338`), and persistence (`src/farmbench/persistence/snapshot-storage.ts:344`, `src/farmbench/persistence/run-manifest.ts:84`).
- Registration/availability: the hub is a single exported entry point (`src/farmbench/engine/state/invariants.ts:117`). It composes dozens of domain checks in a fixed order (`invariants.ts:117-203`).
- Handler: `assertStateInvariants` first enforces `schemaVersion === 1`, clock, unique ids and non-negative sweeps, then delegates.
- Engine mutation: validators are read-only and never repair state; the docstring at `invariants.ts:1-11` states this and the code only throws.
- Scheduler/Night caller: `runTick` validates by default, but the facade passes `validate: false` on non-night phases unless `validateAlways` (`src/farmbench/engine/facade.ts` season cadence; see `lat.md/simulation.md:23`). The dispatcher validates every mutating call regardless of phase.
- Persisted state/invariants: snapshot reads call the same gate (`snapshot-storage.ts:344`).
- Observation/alert: failures surface as thrown `TypeError`/`RangeError` with a subsystem-specific message; the dispatcher converts them to a `VALIDATION_ERROR` envelope with reason `INVARIANT_VIOLATION`.
- Ledger/NAV: `assertFinance` and `assertLedger` run inside the hub (`invariants.ts:126`, `160`).

## Org hierarchy

`assertOrgHierarchy` (`src/farmbench/engine/delegation.ts:145-180`) rejects a duplicate owner id, self-management, unknown managers, a manager with zero span, over-span, and cycles. `assignReport` re-checks the candidate hierarchy and returns typed codes (`MANAGER_NOT_FOREMAN`, `SPAN_EXCEEDED`, `HIERARCHY_INVALID`) (`delegation.ts:183-213`). It is invoked from `assertDelegationState` (`src/farmbench/engine/state/invariants-extra.ts:636`).

## Domain capabilities

`assertDomainCapabilities` (`src/farmbench/engine/active-domains.ts:110-117`) throws a plain `Error` when `enabled && !present`. This violates the documented throw-kind taxonomy (`lat.md/error-model.md:15`: `TypeError` shape, `RangeError` domain, `FarmBenchError` refusal). `classifyToolError` maps an unexpected plain `Error` to `HARNESS_ERROR` with `harness: true` (`src/farmbench/tools/tool-codes.ts:942-955`), so a capability misconfiguration is attributed to the harness instead of the domain. Recorded as `INV-03`.

Enhancement pass correction: `domainCapabilityMap` computes `enabled` and `present` from the same state fields (`active-domains.ts:50-107`), so `enabled && !present` cannot occur for well-typed state - the throw is latent. A `TypeError` replacement would still classify as `HARNESS_ERROR` (`tool-codes.ts:953-955`); only a registered `FarmBenchError` code (added to `ERROR_CODES` and `ERROR_MESSAGES`) yields a non-harness rejection. See `INV-03` in `findings-and-fixes.md`.

## Evidence class

Source-verified (file:line). Runtime not re-probed.
