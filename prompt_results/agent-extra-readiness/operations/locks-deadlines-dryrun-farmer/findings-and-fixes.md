# Findings and fixes - locks-deadlines-dry-run farmer

Ranked by severity. No runtime probe was run.

## F10-1 - Dry run isolates state and args but shares the mutable invocation context (Medium)

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/dry-run.ts#invokeDryRun` (34-36), `#withDryRun` (60-68); `src/farmbench/runner/dispatcher.ts#invokeToolCore` tool context (1438-1454).
- **Live-caller chain:** `invokeToolCore` builds `toolContext` -> `tool.invoke(...)` -> `withDryRun` -> `invokeDryRun(tool, state, args, context)` (36) -> `tool.invoke(previewState, previewArgs, context)`.
- **Why:** `state` and `args` are `structuredClone`d, but `context` (carrying `gridWorld`, `rollupCache`, `seed`, `db`, `runId`) is passed by reference. Any dry-runnable handler that writes through context mutates live session state despite `dry_run:true`. `cachedZoneMean` writes cache entries (`engine/spatial/parallel/rollup-cache.ts`, 147-155) and the only context reader, `get_grid_status`, is observe-domain (not dry-runnable), so the gap is latent today.
- **Exact fix:** In `invokeDryRun`, shallow-clone the context and replace mutable members with copies: `const previewContext = context === undefined ? undefined : { ...context, rollupCache: cloneRollupCache(context.rollupCache), gridWorld: ... }`; or document/enforce that dry-runnable handlers must not mutate context and add a `Object.freeze` assertion in development.
- **Positive regression scenario:** a dry-run of a scheduler tool that reads zone means leaves `rollupCache.entries.size` unchanged in the live session.
- **Negative regression scenario:** a dry-run still returns `previewChanges` identifying the section the handler would change, and a non-dry call still populates the cache.

## F10-2 - `DRY_RUN_DOMAINS` has two authorities (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS` (214-226) and `src/farmbench/tools/input-schema-fallbacks.ts#DRY_RUN_DOMAINS` (317-329).
- **Live-caller chain:** `registry.ts#toolAcceptsDryRun` (229-232) and `registry.ts#validationSchemaFor` (252) use the first; `tools/registry/schema-extras.ts` (10, 35) uses the second to inject `dry_run` into provider schemas.
- **Why:** The sets are identical today, but two sources of truth can drift: a domain added to one would either advertise a flag the dispatcher rejects or hide a flag the dispatcher admits.
- **Exact fix:** Keep one exported set (for example in `registry.ts`) and import it in `input-schema-fallbacks.ts`/`schema-extras.ts`.
- **Positive regression scenario:** removing a domain from the single set simultaneously removes it from dispatch admission and from provider schemas.
- **Negative regression scenario:** existing dry-run domains still expose and accept `dry_run`.

## F10-3 - Active three-strike locks are absent from the default observation (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/tool-codes.ts#withObservationRounds` (121-143); `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry` (597-618).
- **Live-caller chain:** `get_observation` -> `invokeToolCore` (1539-1545) -> `withObservationRounds(data, sessionOperatorTelemetry(session), phase)`.
- **Why:** Locks live in the session, not `FarmState`, so the per-round briefing cannot show them; the agent must explicitly call `get_observation` to see `phaseLocks`. The agent can therefore discover an active lock only by retrying and receiving `LIMIT_REACHED`.
- **Exact fix:** Include a bounded `activeLocks` summary in the standard briefing envelope (or in every envelope's advisory), derived from `sessionOperatorTelemetry(session).phaseLocks`.
- **Positive regression scenario:** after two identical failures, the next observation/briefing lists the tool with `failureCount: 2` and the clearing phase before the third call.
- **Negative regression scenario:** with no failures the field is absent/empty and observation payloads are otherwise unchanged.
