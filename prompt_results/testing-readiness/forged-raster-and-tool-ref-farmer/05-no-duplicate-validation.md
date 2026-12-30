# No duplicate validation

## Scope

The check must not fire twice or accept the reference after a reload.

## Documentation intent

- `lat.md/scoring.md#Schema, observation and NAV` — registry validation is the
  single gate for published tool references.
- `lat.md/error-model.md#Validation boundaries` — boundary failures are
  explicit rejections, never partial state.

## Source verification

- `src/farmbench/engine/enabling-tool-integrity.ts` holds the installed name
  set in a module-level `installedToolNames`; `validateRegisteredToolReference`
  does not mutate state and is deterministic.
- `src/farmbench/tools/registry.ts:1011` calls `installRegisteredToolNames`
  once at import; re-installing replaces (never merges) the set, so a later
  install can only narrow it.

## Runtime observation

- Calling `validateRegisteredToolReference('totally_unknown_tool')` twice
  returns the same `{ok:false, reason:'UNKNOWN_TOOL'}`; no state or cache is
  touched.
- Re-installing a one-name registry still rejects the unknown reference.
- **Duplicate call path:** `finalizeAlert`
  (`src/farmbench/engine/observe-alerts.ts:6020`) validates `alert.requires`
  in the nullish chain (line 6025) and then validates the resolved reference
  again (line 6033). `noticeEnablingTool` (`observe-alerts.ts:5932`) also
  validates the code-mapped reference, and several callers do
  `finalizeAlert(noticeEnablingTool(alert))` (lines 1373, 1393), so the same
  notice is checked up to three times. It is idempotent and has no state
  effect, but it is a duplicate validation.
- **Reload behaviour:** a fresh module instance (cache-busted import / worker
  reload) starts with `installedToolNames === undefined`, so the lenient
  `validateRegisteredToolReference` accepts every reference (including empty
  strings) until `tools/registry.ts` is imported again. The strict wrapper
  throws instead of passing. There is no persisted/installed marker that
  survives reload.

## Status

- Evidence class: `runtime-probed`, `source-verified`
- Outcome: **Partial** — validation is idempotent and cannot widen after a
  re-install; it does fire multiple times per notice, and a reloaded module
  reverts to the lenient pass-through.
- Recorded as F-40-6 (duplicate validation) and F-40-8 (pre-install leniency).
