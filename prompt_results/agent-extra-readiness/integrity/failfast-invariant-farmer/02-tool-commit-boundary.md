# Stage 2 - Tool commit boundary

Does every mutating tool commit through a path that invokes the hub, and does the agent observe rejection on invalid input?

## What works

- The single dispatch path is `invokeTool` in `src/farmbench/runner/dispatcher.ts`: it validates args (`:1270-1303`), invokes the handler (`:1476`), classifies thrown errors (`:1477-1494`), narrows the result code (`:1495-1508`) and then runs the commit gate:

  ```ts
  // dispatcher.ts:1538-1554
  if (!isReadOnlyTool(tool) || nextState !== session.run.state) {
    try { assertStateInvariants(nextState); }
    catch (error) { return rejectedToolEnvelope(session, 'VALIDATION_ERROR',
      { tool: name, reason: 'INVARIANT_VIOLATION', message: errorMessage(error) }, ...); }
  }
  ```

  The rejected envelope is returned **without assigning** `nextRun` to the session (`:1556`), so a hub failure aborts the commit.
- `isReadOnlyTool` (`src/farmbench/tools/registry-types.ts:128-131`) treats `readOnly: false` as authoritative over the `get_` prefix ("so a paid `get_` mutation is not misclassified"), and the `nextState !== session.run.state` arm still catches a read-only tool that returns new state.
- Nested tool invocations inside handlers (`workforce.ts:67`, `finance.ts:344`, `finance-credit.ts:106`, `machinery.ts:1367`, `consultation.ts:401`, `observability.ts:2310`) return through the outer handler, so their final state is still gated once at `:1540`.
- `dry_run` executes on a `structuredClone` and returns the original state (`src/farmbench/tools/dry-run.ts:27-57`), so a preview cannot commit.

## What is missing

- `F-08`: a handler that returns corrupt state is reported to the agent as `VALIDATION_ERROR` (an agent-input code) and the round is charged; no harness fault is recorded. See [07-failfast-enforcement.md](07-failfast-enforcement.md#f-08).
- `F-09`: the per-call commit does not run `assertNoCatalogReferences`, although the facade does at every transition (`facade.ts:307,349`) and the docs describe the guard as a dispatch check. A handler returning catalog-aliased state can commit for one call.
- The direct-call tool seam bypasses the dispatcher only in the dashboard preview (`src/_elysia/app/src/sessions/manager.ts:728`, `dry_run: true`), which returns no state to the session.

## Verdict

Functional. Every mutating tool path in `src/` funnels through the dispatcher's hub check; the gaps are attribution and a missing adjacent guard, not a bypass of the hub.
