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
- **Re-verified:** `src/farmbench/tools/dry-run.ts:34-36` still clones `state`/`args` and forwards `context`, and `src/farmbench/runner/dispatcher.ts:1438-1454` still builds that context with `gridWorld`, `rollupCache`, `seed`, `db` and `runId` (source-verified).
- **Precision correction:** "the only context reader" is too broad - many dry-runnable handlers read immutable context fields (`catalog`, `seed`, `capacityResources`). The accurate claim is that `get_grid_status` (`src/farmbench/tools/registry/grid.ts:48-101`) is the only reader of the mutable `gridWorld`/`rollupCache` members, and it is `observe`-domain and not dry-runnable.
- **Fix assessment:** Valid direction, needs improvement. No `cloneRollupCache` helper exists; clone via `createRollupCache(scope)` plus copied entries (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:54`) or freeze the context in development. `db` cannot be cloned, so it must be documented as read-only rather than copied.

## F10-2 - `DRY_RUN_DOMAINS` has two authorities (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS` (214-226) and `src/farmbench/tools/input-schema-fallbacks.ts#DRY_RUN_DOMAINS` (317-329).
- **Live-caller chain:** `registry.ts#toolAcceptsDryRun` (229-232) and `registry.ts#validationSchemaFor` (252) use the first; `tools/registry/schema-extras.ts` (10, 35) uses the second to inject `dry_run` into provider schemas.
- **Why:** The sets are identical today, but two sources of truth can drift: a domain added to one would either advertise a flag the dispatcher rejects or hide a flag the dispatcher admits.
- **Exact fix:** Keep one exported set (for example in `registry.ts`) and import it in `input-schema-fallbacks.ts`/`schema-extras.ts`.
- **Positive regression scenario:** removing a domain from the single set simultaneously removes it from dispatch admission and from provider schemas.
- **Negative regression scenario:** existing dry-run domains still expose and accept `dry_run`.
- **Re-verified:** `src/farmbench/tools/registry.ts:214-226` and `src/farmbench/tools/input-schema-fallbacks.ts:317-329` are still identical 11-domain sets, and `src/farmbench/tools/registry/schema-extras.ts:10,35` still imports the exported copy (source-verified).
- **Fix assessment:** Valid as written.

## F10-3 - Active three-strike locks are absent from the default observation (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/tool-codes.ts#withObservationRounds` (121-143); `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry` (597-618).
- **Live-caller chain:** `get_observation` -> `invokeToolCore` (1539-1545) -> `withObservationRounds(data, sessionOperatorTelemetry(session), phase)`.
- **Why:** Locks live in the session, not `FarmState`, so the per-round briefing cannot show them; the agent must explicitly call `get_observation` to see `phaseLocks`. The agent can therefore discover an active lock only by retrying and receiving `LIMIT_REACHED`.
- **Exact fix:** Include a bounded `activeLocks` summary in the standard briefing envelope (or in every envelope's advisory), derived from `sessionOperatorTelemetry(session).phaseLocks`.
- **Positive regression scenario:** after two identical failures, the next observation/briefing lists the tool with `failureCount: 2` and the clearing phase before the third call.
- **Negative regression scenario:** with no failures the field is absent/empty and observation payloads are otherwise unchanged.
- **Re-verified:** `src/farmbench/tools/tool-codes.ts:121-143` and `src/farmbench/runner/dispatcher.ts:1539-1545,597-618` still carry `phaseLocks` only through the `get_observation` projection; the only other consumer is attempt telemetry (`src/farmbench/season/attempt.ts:615`) (source-verified).
- **Fix assessment:** Needs improvement. `buildObservation` is state-only and has no session, so inject the lock summary in `observationWithSessionContext` (`src/farmbench/runner/dispatcher-transcript.ts:63-98`) or in the envelope `advisory` (`src/farmbench/runner/dispatcher.ts:692-711`), not in `buildObservation`.

## New findings (enhancement pass)

## NEW-01 - Dry-run previews skip the dispatcher's invariant gate (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/dry-run.ts#invokeDryRun` (27-57); `src/farmbench/runner/dispatcher.ts#invokeToolCore` invariant check (1518-1535).
- **Live-caller chain:** `invokeToolCore` -> `tool.invoke` -> `withDryRun` -> `invokeDryRun` -> handler on `previewState`; the preview state is only hashed into `data` and never validated.
- **Why:** The real dispatch path runs `assertStateInvariants(nextState)` before committing, but the preview state lives inside `data` while the dispatcher only checks the returned original state. A preview can therefore report `code: 'OK'` and `stateChanged: true` for a state the real call would reject as `VALIDATION_ERROR`/`INVARIANT_VIOLATION`, misleading the agent about whether the action is legal.
- **Exact fix:** In `invokeDryRun`, run `assertStateInvariants(result.state)` on the preview state (catching the throw and returning it as the preview `code`/`data`) so the preview carries the same legality gate as dispatch.
- **Positive regression scenario:** A dry run whose preview would violate an invariant returns the invariant rejection instead of a success preview.
- **Negative regression scenario:** A valid preview keeps its current `DryRunPreview` shape and `previewChanges`.

## Enhancement pass summary

- F10-1: Confirmed (evidence detail corrected: only reader of the mutable context members).
- F10-2: Confirmed.
- F10-3: Confirmed (fix target improved to the session-aware projection).
- NEW-01: New Low - dry-run preview bypasses invariant validation.
- Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new.
