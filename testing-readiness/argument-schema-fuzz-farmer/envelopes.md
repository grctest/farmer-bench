# Envelopes

**Verdict: guarded.** Failed calls return structured `ToolFailureData`, successful calls preserve caller data, and both narrowing guards behaved correctly in every probe — with one type-level caveat about the failure branch.

## Intent

`lat.md/public-api.md#Tool envelopes`: "`ToolEnvelope` discriminates on `ok`: the failed branch carries `ToolFailureData` while the successful branch keeps the caller-supplied `TData` (default `unknown`). `isSuccessfulEnvelope` and `isFailedEnvelope` narrow for filter and every call sites. These are published through `src/farmbench/public/ops-runner.ts`, while `src/farmbench/api-manifest.json` pins the generated runtime surface." `lat.md/error-model.md#Tool result codes` and `#Harness faults` require stable codes and bounded typed fault records.

## Reality (code-traced)

- `src/farmbench/runner/dispatcher.ts:226-241` `ToolEnvelopeBase` — `status`, `code`, `stateHash`, `navCents`, `roundsUsed`, `roundsLeft`, `availableTools`, optional `phaseClosed`.
- `src/farmbench/runner/dispatcher.ts:243-253` `ToolFailureData` — optional `reason`, `message`, `tool`, `issues[]`, `harness`.
- `src/farmbench/runner/dispatcher.ts:264-268` `ToolEnvelope<TData>` — `{ok:true, data:TData} | {ok:false, data:TData & ToolFailureData}`. The intersection means a typed `TData` is still present on failures; consumers must not assume `data` is *only* failure data.
- `src/farmbench/runner/dispatcher.ts:271-282` `isSuccessfulEnvelope` / `isFailedEnvelope` — literal `ok === true` / `ok === false` checks.
- `src/farmbench/runner/dispatcher.ts:514-535` `envelope()` computes `status` via `toolStatusForCode`, `code` via `requireToolResultCode`, and captures a cached snapshot (`stateHash`, `navCents`). `:545-555` `rejectedToolEnvelope` charges a round (except read-only in reflection) and calls `envelope(..., false, ...)`.
- `src/farmbench/runner/dispatcher.ts:743-784` `invokeToolInternal` projects result data through `observationWithSessionContext` and `boundToolResultData` before recording a transcript entry; `:1252-1266` recomputes `ok` from `status` (`ok`/`queued`/`partial` → true) and returns the final envelope.
- `src/farmbench/public/ops-runner.ts:51-63` re-exports the three types and `createSession`, `invokeBatch`, `invokeTool`, `isFailedEnvelope`, `isSuccessfulEnvelope`, `sessionState`; `src/farmbench/api-manifest.json:571-587` pins `invokeTool`, `invokeBatch`, `isFailedEnvelope`, `isSuccessfulEnvelope` in the published surface.
- `src/farmbench/core/errors.ts:155-163, 175-196` — `HarnessFault`, `MAX_HARNESS_FAULTS = 32`, `harnessFaultFrom`, `appendHarnessFault`; `dispatcher.ts:786-793` records them on harness-classified throws.

## Probe evidence (seed 1)

| Probe | `ok` / `status` / `code` | `data` keys | Narrowing | Classification |
|---|---|---|---|---|
| `get_observation {}` | `true / ok / OK` | observation fields (`yearIndex`, `day`, `phase`, `cashCents`, `opportunities`, `crewHint`, …) | `isSuccessfulEnvelope=true`, `isFailedEnvelope=false` | guarded |
| `get_observation []` / `"hello"` / `42` | `false / rejected / VALIDATION_ERROR` | `tool`, `issues` | failed=true, success=false | guarded |
| `get_observation {dry_run:true}` | `false / rejected / VALIDATION_ERROR` | `tool`, `issues` (`/dry_run`) | failed=true | guarded |
| `plant_field {}` | `false / rejected / VALIDATION_ERROR` | `tool`, `issues` (10 structured issues) | failed=true | guarded |
| `plant_field` unknown crop | `false / rejected / UNKNOWN_CROP` | domain data | failed=true | guarded |
| `sell_spot` evening (no quote) | `false / error / INVALID_SALE` | `reason` | failed=true | guarded envelope, misleading status |
| `start_work_order {operation:'irrigate_run', field_id:'F-001'}` | `false / rejected / VALIDATION_ERROR` | `reason`, `enablingTool:'irrigate_field'` | failed=true | guarded |
| `buy_livestock {head:1e12}` | `false / error / HOUSING_CAP_EXCEEDED` | `speciesId`, `cap`, `currentHead`, `requested` | failed=true | guarded |
| `manage_livestock` on herd-less state (probe-only `livestock:[]`) | `false / rejected / TOOL_NOT_AVAILABLE` | `enablingTool:'buy_livestock'` | failed=true | guarded |
| All above | — | `harnessFaults` stayed **0** in every session | — | guarded |

`isFailedEnvelope` and `isSuccessfulEnvelope` were called on each `invokeTool` result and always agreed with the `ok` literal. No envelope lacked `stateHash`/`navCents`/`availableTools`, and no failure lacked at least one of `reason`/`message`/`issues`/domain data.

Caveat (type-level, not observed at runtime): because the failed branch is `data: TData & ToolFailureData`, a caller that supplies a concrete `TData` and narrows with `isFailedEnvelope` still sees all of `TData`'s fields typed as present. The prompt's "successful calls preserve typed data" holds; "failed calls return `ToolFailureData`" holds as an intersection, not a replacement. This is a design caveat worth documenting, not a crash.

## Cross-relevance

- `agent-readiness-v2/certified-organic-ecosystem-farmer/stage-7-profit-and-agent-loop.md:11` records that persona mutations "returned a real envelope and mutated state"; this audit confirms envelope structure across malformed calls too.
- `agent-readiness-v2/perennial-orchard-vineyard-farmer/stage-4-yield-path.md:28` notes dispatcher probes return envelopes regardless of provider-schema limits; confirmed.
- No v2 finding specifically disputes envelope narrowing. The sibling `adversarial-exploit-farmer` audit covers batch rollback and idempotency envelopes separately; this document stays on shape/narrowing.
