# 03 — Work windows: do fit conditions gate the available window?

**Stage question:** does `assessWorkWindow` close the spray, harvest and outdoor windows when
the field is not trafficable, and does the agent see that verdict before booking?

**Evidence classes:** `runtime-probed` (`probe-mud-trafficability.seed1.out` → `workWindows`),
`source-verified` (`src/farmbench/engine/work-windows.ts`,
`src/farmbench/tools/registry/work-windows.ts`, `src/farmbench/tools/work-window-gates.ts`,
`src/farmbench/tools/registry-work-orders.ts`),
`doc-verified` (`lat.md/weather.md#Work windows`).

## The mechanics as written

`assessWorkWindow(state, trafficable, options)` returns three verdicts — `spray`, `harvest`,
`outdoor` — each with `{status, reasons, code, enablingTool}`
(`work-windows.ts:189-302`).
`spray` is closed by lightning, `sprayTrafficable` or smoke; `harvest` and `outdoor` are
closed by lightning, `!trafficable` or smoke. The trafficability code is `TRAFFICABILITY`
with enabling tool `install_tile`.

`workWindowOperationForOrder` maps an operation string onto the three buckets
(`work-windows.ts:331-339`): `spray` → spray,
`harvest` → harvest, everything else (`till`, `plant`, `fertilize`, …) → outdoor.
`workWindowGateForOrder` wraps `workWindowGate(state, bucket, trafficable)`.

## Measured behaviour (seed 1, field F-001, work-window seam enabled)

Frozen field (soil 0 °C, cached flag false), `manage_work_windows {action:'read', fieldId:'F-001'}`:

| Verdict | Status | Code | Reasons |
|---|---|---|---|
| spray | `marginal` | `OK` | `smoke:42` |
| harvest | `closed` | `TRAFFICABILITY` | trafficability, smoke:42 |
| outdoor | `closed` | `TRAFFICABILITY` | trafficability, smoke:42 |

Same result through a direct `assessWorkWindow(state, false)` call: harvest and outdoor
close, **spray stays `OK`**. `operationMapping` confirms till/plant/fertilize → `outdoor`,
spray → `spray`, harvest → `harvest`.

## What works

- Harvest and outdoor verdicts close the moment `trafficable` is false and return
  `TRAFFICABILITY` with `enablingTool: install_tile`.
- The map from operation name to window bucket now covers every operation (outdoor default),
  so a `till`/`fertilize` gate cannot bypass the window.
- `createOperationWorkOrder` consults `workWindowGateForOrder(state, operation,
  isTrafficable(field.soil) || trafficOverride)` against fresh soil truth
  (`registry-work-orders.ts:1097-1107`).
- `spray_field` has a separate `workWindowBlock` gate that passes `sprayTrafficable` explicitly
  (`tools/work-window-gates.ts:28-36`,
  `registry/field-work.ts:363`).

## What is broken

### The spray verdict ignores its `trafficable` argument

`work-windows.ts:200`:

```ts
const sprayTrafficable = resolvedOptions.sprayTrafficable ?? true;
```

The `trafficable` positional argument is never used for spray. Consequences, all
`runtime-probed`/`source-verified`:

1. `manage_work_windows read` calls `assessWorkWindow(state, field?.trafficable ?? true)`
   with no options (`registry/work-windows.ts:48`)
   → returns spray **open** on a frozen field.
2. `get_field_microclimate` and `get_observation`'s weather block do the same
   (`observe-views.ts:3231`) → the agent's
   consolidated weather view says spray is fit when the ground is frozen.
3. `createOperationWorkOrder` calls `workWindowGateForOrder` with no options, so the generic
   window gate does not close a `spray` operation on trafficability. In practice `spray_field`
   still refuses via `workWindowBlock`, but the two authorities disagree.
4. `lat.md/weather.md#Work windows` states "Spray, harvest and outdoor verdicts all respect
   trafficability" — not true for the top-level `spray` verdict.

### Missing: no warning when the work-window seam is off

`enableWorkWindows` is opt-in; a fresh run has `extendedSystems.workWindow` undefined, so
smoke/lightning are always neutral. Trafficability still closes harvest/outdoor through the
positional argument. An agent that never calls `manage_work_windows enable` gets a
half-populated window (trafficability only).

## Fixes

1. In `assessWorkWindow`, derive the default from the positional argument:
   ```ts
   const sprayTrafficable =
     resolvedOptions.sprayTrafficable ?? trafficable;
   ```
   and make the same default for the smoke/lightning `assessWorkWindow` callers.
2. Add `assessWorkWindow` test: `assessWorkWindow(state, false).spray.code === 'TRAFFICABILITY'`
   and `manage_work_windows read` reports `spray.status === 'closed'` on a frozen field.
3. Enable the work-window seam by default in `createRun` and document `manage_work_windows`
   as a read (not an opt-in).

**Evidence class:** `runtime-probed` + `source-verified` + `doc-verified`.
