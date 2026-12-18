# Stage 5 — Invocation

**Question (section 3.5/3.12):** does a listed info tool reach `invokeTool` and return a real `ok` envelope? Does a listed tool ever return a phase-lock rejection?

## What works (source-verified)

- `src/farmbench/runner/dispatcher.ts#invokeTool` (line 944) → `invokeToolCore` (line 1084, called at line 1047); `src/farmbench/runner/scripted.ts#invokeDirectTool` (line 990) → the same `invokeToolCore` (line 998); `invokeBatch` (line 1766) drives each call through the same core. One guard order is shared by all paths, matching `lat.md/tools.md#Dispatcher sessions` and `lat.md/runner-internals.md#Guards, limits, and validation`.
- `get_info_network` (`observe.ts:1523`) returns `code: 'OK'` with `informationNetworkSnapshot(state)`. `toolStatusForCode` (`registry-types.ts:434`) maps `OK` → `'ok'`, and `invokeToolCore` sets `ok = status === 'ok' || 'queued' || 'partial'` (`dispatcher.ts:1698`). The `ToolEnvelope` union (`dispatcher.ts:707-752`, `lat.md/public-api.md#Tool envelopes`) carries `ok`, `status`, `code`, `stateHash`, `navCents`, `roundsUsed/Left`. So a successful info call is a real discriminated `ok` envelope, not a notice. It is a pure read (handler returns the input `state`), and `isReadOnlyTool` is true via the `get_` prefix, so it is admitted at night and reflection too.
- `scout_field_visit` (`info-economy.ts:628`) returns a real state mutation on success: `payCash`, `addOwnerHours`, `appendScoutingRecord`, `appendFieldScoutingObservation`, `code: 'OK'`. The dispatcher commits the replacement state (`dispatcher.ts:1618`, non-read-only branch), so it is functional, not advisory-only, in the interactive phases.
- `envelope`'s `canonicalToolCode` (line 714) normalizes result codes only; `requireToolResultCode` (tool-codes.ts:971) keeps the wire code closed.

## What is broken or missing

- **Advertised-but-uncallable (F1).** `invokeToolCore`'s night gate at `dispatcher.ts:1242-1262`:

  ```
  if (phase !== 'reflection' && !isInteractivePhase(clockPhase) && !rejectionRead &&
      name !== 'end_phase' && name !== 'end_day') -> PHASE_NOT_ALLOWED
  ```

  `rejectionRead = isReadOnlyTool(tool)` (line 1194). For `scout_field_visit`, `isReadOnlyTool` is false (name does not start `get_`, no `readOnly: true`), and night is non-interactive with zero rounds (`PHASE_WINDOWS`). Since `availableToolsForSession` admits it at night (stage 2), the tool is listed and then rejected with `PHASE_NOT_ALLOWED` (message: "night is non-interactive; commit actions before end_phase"). The same applies to `get_advice` (explicit `readOnly: false`), `attend_event`, and any other non-read-only `'*'` tool — a broader class than the three named in the prior audit.
  - Mitigation: the provider loop never prompts at night (`session.ts:596/776`) and the evening prompt says night is passive (`prompt.ts:639-642`), so this is latent for the standard AI persona; it is observable through direct dispatch, `availableTools()`, and human play at night.
- No callable-but-undiscoverable direction was found: anything `invokeToolCore` admits is in `availableTools(session)` (membership guard at `dispatcher.ts:1297-1299`), and bankruptcy/external-labor gates are mirrored in discovery except for the F5 asymmetry.
- Phase-lock rejections report `lockedUntilPhase: 'next phase'` and `phaseLockRecovery` is cleared on phase advance (`dispatcher.ts:824-825, 1660-1661, 1687-1688`), so a lock does not leak across a phase boundary.

## How to fix

- Apply the `availableToolsForSession` fix (stage 2) so night discovery matches the night gate; this removes the advertised-but-uncallable seam at its source rather than adding a second guard.
- If the product intent is that scouting must be settled before night, narrow `scout_field_visit`/`get_advice`/`attend_event` to `'M/A/E'` in their registry declarations as a defense in depth.

**Live-caller chain:** `invokeToolCore` (`dispatcher.ts:1084`) ← `invokeTool` (`:944`, call `:1047`), `scripted.ts#invokeDirectTool` (`:990`, call `:998`), `invokeBatch` (`:1766`); night gate uses `isReadOnlyTool` (`registry-types.ts:131`) and `PHASE_WINDOWS` (`clock.ts`), discovery membership guard at `dispatcher.ts:1297`.
