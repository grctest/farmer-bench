# Unknown reference

**Verdict: guarded after registry installation; pass-through before it is a documented design choice.**

## Intent

`lat.md/v6-remediation.md#Schema, observation and NAV` says `validateRegisteredToolReference` returns `EMPTY_REFERENCE`/`UNKNOWN_TOOL` once names are installed and deliberately passes references through before installation; `error-model.md#Validation boundaries` requires explicit rejections at boundaries.

## Reality (source-verified)

- `src/farmbench/engine/enabling-tool-integrity.ts:32-43` — `EMBEDDED_ACTION = /\s+action[:=]\s*(.*)$/i`; `parseToolReference` strips an ` action:`/` action=` suffix.
- `:58-85` — `validateToolReference(reference, toolSource)` returns `EMPTY_REFERENCE` for a blank tool and `UNKNOWN_TOOL` when the name is absent from the source.
- `:93-132` — `installedToolNames` starts `undefined`; `validateRegisteredToolReference` passes through unchanged until `installRegisteredToolNames` is called.
- `src/farmbench/tools/registry.ts:647` — `installRegisteredToolNames(providerVisibleTools())` at registry construction.

## Observed (runtime-probed)

| Call | Result |
|---|---|
| `validateRegisteredToolReference('UNKNOWN_TOOL')` before install | `{ok:true, tool:'UNKNOWN_TOOL'}` |
| `validateRegisteredToolReference('')` before install | `{ok:true, tool:''}` (no `EMPTY_REFERENCE`) |
| after installing `['get_grid_status','sell_spot']`, `'UNKNOWN_TOOL'` | `{ok:false, reason:'UNKNOWN_TOOL'}` |
| after install, `'sell_spot'` | `{ok:true}` |
| after install, `'get_grid_status:read'` | `{ok:false, reason:'UNKNOWN_TOOL'}` — the suffix syntax is `get_grid_status action: read`, not `:read` |

## Classification

**Guarded** for provider-facing construction. The empty-reference pass-through before install is intentional for bare state builders but means blank references are not rejected at the earliest possible point; recorded as a Design note.
