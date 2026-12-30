# Verification

Re-derived on 2026-12-29 against the current `src/`, `lat.md/` and seed-1 reference artifacts. Evidence classes used:

- `source-verified` — code/doc trace with file/symbol and live caller chain.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher probes in `probes/`.
- `injected-state-probe` — seed-1 run with an injected oversized filler/field list to cross the 512 KiB cap.
- `committed-artifact` — `docs/reference/scripted-year-baseline.json` (seed 1 full-year outcome/NAV/final hash).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller chain |
|---|---|---|---|---|
| `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` | yes | yes | yes | `invokeTool` (`dispatcher.ts:961`) → `invokeToolInternal` → `invokeToolDispatch` (`dispatcher.ts:1092`); `conversation.ts:136` |
| `src/farmbench/runner/dispatcher-transcript.ts#estimateJsonBytes` | yes | yes | yes | `boundToolResultData` (`dispatcher-transcript.ts:549`) |
| `src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES` | yes | yes | yes | `boundToolResultData` (`dispatcher-transcript.ts:550,563,569`) |
| `src/farmbench/engine/observe.ts#cachedObservation` | yes | yes | yes | `buildDayPrompt` (`providers/prompt.ts:537`); `tests/unit/engine/observe-cache.test.ts` |
| `src/farmbench/runner/observability.ts#applyAgentObservability` | yes | yes | yes | `observationWithSessionContext` (`dispatcher-transcript.ts:345`) → `invokeToolDispatch` (`dispatcher.ts:1086`) |
| `src/farmbench/core/canonical.ts#canonicalHash` | yes | yes | yes | `boundToolResultData` (`dispatcher-transcript.ts:570`); `observability.ts:73` |

All cited symbols are exported where the prompt expects; no zero-caller anchors.

## lat.md anchors checked

| Reference | Resolved |
|---|---|
| `lat.md/runner-internals.md#Turn transcripts` | yes |
| `lat.md/runner-internals.md#Observation and result caching` | yes |
| `lat.md/providers.md#Fidelity and perturbation` | yes |
| `lat.md/providers.md#Prompt module` | yes |

## Probes

All probes run with `--seed 1` and are stored under `probes/` (`.ts` + captured `.out`).

| Probe | What it exercises | Observed |
|---|---|---|
| `probe-01-orientation.seed1.ts` | Built day prompt, `get_observation` schema, natural read, forced bound | Prompt 78,242 chars; no `truncated`/`524288` mention; tool description generic; natural read 100,625 B, estimate 524,289, not bounded; cleaned over-cap bound returns all 6 fields (`bytes: 629,019`, `limit: 524,288`, `previewChars: 2,000`) |
| `probe-02-conservative-sizing.seed1.ts` | `estimateJsonBytes` vs `JSON.stringify` bytes across value shapes | Conservative on every serializable shape; shared-reference DAG returns `limit + 1` (`524,289` for 68 B); natural observation estimate `524,289` vs actual `100,625` |
| `probe-03-digest-preview.seed1.ts` | Bound envelope fields, digest recomputation, retention, undefined values | `bytes` matches; `digest` matches `canonicalHash(original)` and a JSON round-trip; digest not computable from payload; original absent from transcript/idempotency; undefined property throws |
| `probe-04-critical-survival.seed1.ts` | Natural + synthetic critical alerts/deadlines/enabling tools | 1/18 natural wake-worthy alert (`reserve:feed:H-001`) and 7/7 deadlines survive; >8 drops flagged with ids; `changes.alerts`/`changes.deadlines` handled; `herdCare` slice is top-level (real data nests it under `readiness`); >1,200-char critical preview degrades to `"N item(s)"` with no ids (top-level `critical` keeps them) |
| `probe-05-cache-honesty.seed1.ts` | `cachedObservation`, observability ordering, idempotent replay, delta | Cache keyed by state identity/options; observability applied downstream; replay identical; delta carries no raw data; mutation visible on next read |
| `probe-06-overcap-live.seed1.ts` | Live `invokeTool(get_observation)` with 3,000 fields | Throws `TypeError: Canonical JSON does not allow values of type undefined`; no harness fault or transcript entry recorded |
| `probe-07-conversation-cut.seed1.ts` | Already-bounded envelope through `appendBatchResults` | 2,043-char message; digest and alert ids survive, `CRITICAL:` preview and deadlines cut mid-alert; ends `…[truncated]` |
| `probe-08-natural-read-cut.seed1.ts` | Natural 100 KB `get_observation` through `appendBatchResults` | 2,043-char message; **0/18 alerts, 0/7 deadlines**, no digest/critical/truncated field; raw `…[truncated]` marker only |

## Committed seed-1 reference artifact

`docs/reference/scripted-year-baseline.json` records a completed 365-day seed-1 scripted year (`outcome: completed`, `terminalNavCents: 12064668`, `finalHash: 362bcd64…d8c8b`). It carries no observation-size, digest or tool-result telemetry, so it confirms year-scale completion only and does not exercise the 512 KiB bound.

## Limitations

- Full 365-day live dispatcher runs are impractical in this environment (~10 s+ per simulated day). Year-scale claims rest on source verification and the committed reference artifact; the truncation path itself was exercised with short seed-1 probes and an injected oversized state.
- `probe-06` is an injected-state probe: the farm state's field list was cloned to force the observation over 512 KiB. It reproduces the exact natural data shape (including the `undefined` optional properties) rather than inventing one.
- `probe-07` rebuilds the model-facing message directly with `appendBatchResults`; the provider loop uses the same function (`providers/session.ts:1212`).
- No `src/`, `tests/`, catalog, config or `lat.md/` file was modified.

## Summary

- Anchors checked: 6; missing anchors: 0
- Probes executed: 8; captured outputs: 8
- Critical contract failures reproduced: 2 (`probe-06` live throw; `probe-08` silent critical loss)

