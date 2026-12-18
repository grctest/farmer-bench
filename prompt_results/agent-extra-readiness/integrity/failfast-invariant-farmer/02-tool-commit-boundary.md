# Stage 2 — Tool commit boundary: does every mutating tool commit through the hub, and does the agent see a rejection?

Prompt stage: §3.2 "Tool commit boundary — does each mutating tool commit through a path that invokes the hub, and does the agent observe rejection on invalid input?"

## Contract as documented

- `lat.md/tools.md#Dispatcher sessions` (:21-23): a handler never writes the live run; it returns a replacement `FarmState` that the dispatcher commits only after validation and idempotency checks.
- `lat.md/error-model.md#Tool result codes` (:19-23): the dispatcher returns a structured envelope; agent input is `VALIDATION_ERROR`, engine refusal keeps a domain code, and a true programming fault is `HARNESS_ERROR`.
- `lat.md/error-model.md#Error taxonomy` (:15): `TypeError` means wrong shape/type, `RangeError` an out-of-domain value, `FarmBenchError` a valid call the farm refuses; `HarnessError` "marks programming faults that must fail the attempt".
- `lat.md/invariants.md` (:7): every check is structural and never repairs state.

## The actual commit path

`invokeTool` (`src/farmbench/runner/dispatcher.ts`, :944-966)
-> `invokeToolInternal` (:973-994)
-> `invokeToolDispatch` (:997-1071), which calls
-> `invokeToolCore` (:1084)

Inside `invokeToolCore`:

1. Guards before the handler: call-id length, fingerprint conflict, idempotency cache, unknown/non-admitted tool (:1146-1176), phase (:1178-1192), external-labour policy (:1195-1207), dry-run admission (:1208-1225), undefined args (:1226-1240), non-interactive night gate (:1242-1262), prerequisite domain (:1264-1283), bankruptcy (:1285-1295), session availability (:1297-1326), three-strike lock (:1328-1344), arg shape (:1346-1360), and `validateToolArgs` (:1362-1379).
2. The handler runs in a `try` (:1555-1556); a throw is classified by `classifyToolError` and returned as an envelope (:1557-1574), with `pushHarnessError` only for harness-classified faults (:1559-1561).
3. After the handler, if the tool is not read-only **or** the state object changed:

   ```ts
   if (!isReadOnlyTool(tool) || nextState !== session.run.state) {
     try {
       assertStateInvariants(nextState);
       assertNoCatalogReferences(nextState, session.run.catalog);
     } catch (error) {
       const rejected = rejectedToolEnvelope(session, 'VALIDATION_ERROR', {
         tool: name,
         reason: 'INVARIANT_VIOLATION',
         message: errorMessage(error),
       }, { chargeRound: countRound });
       ...
       return rejected;   // dispatcher.ts:1638
     }
   }
   ```

   (`src/farmbench/runner/dispatcher.ts`, :1618-1640.)
4. Only then is `nextRun` assigned (:1641) and `session.run = nextRun` (:1695); the transcript entry is recorded by the outer dispatch wrapper (:1062-1068) and the final envelope is cached for idempotency (:1069).

`isReadOnlyTool` (`src/farmbench/tools/registry-types.ts`, :131-134) is `readOnly === true` or a `get_*` name, with an explicit `readOnly: false` winning over the prefix. The single paid `get_` mutation, `get_advice`, declares `readOnly: false` (`src/farmbench/tools/registry/info-advice.ts`, :244), so it is hub-checked.

Dry runs never commit: `invokeDryRun` (`src/farmbench/tools/dry-run.ts`, :27-57) clones state, runs the handler on the clone and returns the **original** state with a preview digest, so the dispatcher's check sees an unchanged state.

## What works

- Every mutating tool result is hub-checked before commit; the only skip is a read-only tool that returned the identical state object. A read-only tool that mutates by returning a new object is still checked (the `||` condition).
- A failed hub check aborts the commit: `nextState` is not assigned, so the session keeps its previous state. The rejection is a normal `ToolEnvelope` with `ok: false`, `status: 'rejected'`, code `VALIDATION_ERROR`, a `reason` and a `message`, which the provider sees in the tool result.
- The catalog-reference guard runs only after the hub passes, so a handler cannot smuggle catalog identity into state even when the structural check passes.
- Handler-thrown faults are classified: an unexpected `TypeError`/`RangeError` escaping a handler becomes `HARNESS_ERROR` with `harness: true` (`src/farmbench/tools/tool-codes.ts#classifyToolError`, :1017-1031) and is recorded in `session.harnessErrors` (`dispatcher.ts#pushHarnessError`, :1073-1080), which later fails the attempt (`src/farmbench/providers/session.ts`, :1358-1360).
- The same gate is applied by `invokeBatch` per call (`src/farmbench/runner/dispatcher.ts`, :1812-1821), so there is no batch-level bypass.
- Rejections are retained in the transcript with their error code by the outer wrapper (:1062-1068).

## What is broken or missing for an AI agent

1. **Hub failures are attributed to the agent, not the harness (HUB-03).** The post-handler hub check hardcodes `VALIDATION_ERROR` with no `harness` flag (:1626-1635), while the same kind of unexpected `TypeError` thrown one frame earlier inside the handler becomes `HARNESS_ERROR`. Consequences: the rejection charges a round (`chargeRound: countRound`), the attempt continues, and `session.harnessErrors` stays empty, so a systematic engine defect that produces invalid state is scored as agent misbehaviour rather than failing the attempt. This contradicts `lat.md/error-model.md` (:15) and `lat.md/tool-domains.md#Result codes` (:39).
2. **`end_phase` is itself hub-checked before it can advance (HUB-03).** `end_phase` is not read-only (`src/farmbench/tools/registry/clock.ts`, :15-108), so if the current state is invalid the no-op handler result fails the check at :1620 and the dispatcher returns at :1638 before the `isEndPhase` branch at :1651-1691. The agent cannot end the phase; the only alternatives are the round-limit auto-close (:776-829) or `advance_one_day` (:1453-1523), both of which then surface the invalid state as an uncaught throw classified as a harness fault. At night `advance_one_day` is phase-blocked (`src/farmbench/tools/registry/labor.ts`, :867-877, phase `M/A/E`), so the agent may be left with no advancing call at all and the attempt can be labelled `round_budget`.
3. **The phase-advance mutations bypass the post-handler check.** `end_phase`, `end_day` and `advance_one_day` return early (:1400-1523) before the hub check at :1618; their state transitions are validated only by `endPhase` (`src/farmbench/engine/facade.ts`, :329-347), i.e. at Night only. See stage 3 and HUB-02.
4. **The hub is a post-condition only.** The incoming `session.run.state` is never validated before the handler runs; an invalid input state is only detected by whatever the handler leaves behind. Combined with (2), the failure is discovered at the least convenient point.

## Fixes

- In `invokeToolCore` (:1626-1635), classify a hub failure as a harness fault: call `pushHarnessError(session, error, 'invariant:' + name)` and return `HARNESS_ERROR` with `harness: true` (or throw a `HarnessError` so `classifyToolError` owns the mapping). Keep `VALIDATION_ERROR` only for failures proven to originate in agent arguments, e.g. by validating the pre-call state first and attributing the delta.
- Validate `session.run.state` once when it enters a new tick/phase (or cache the last validated state identity), and skip the redundant post-handler check when the handler returned the same validated state. That removes the `end_phase` lock without weakening the gate.
- Exempt `end_phase`/`end_day`/`advance_one_day` from the post-handler hub and rely on a hub check inside the phase transition (which should then run on every tick, see HUB-02), or wrap the phase transition in the same try/classify path as handlers.
