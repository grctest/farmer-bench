# Stage 3 — Work windows

The agent expects fit conditions to gate the available work window, and expects a way to wait for a field to become fit. What ships is a read-only advisory whose trafficability input affects only the `outdoor` status, and a "rest until fit" primitive that actually waits for the *owner* to recover.

## What works

- `manage_work_windows` is a registered tool (`src/farmbench/tools/registry/work-windows.ts:18-62`, name at `:22`, domain `observe`, phases `M/A/E`) with two actions: `enable` (`:32-37`) and `read` (`:38-55`). Its fallback schema exposes `action` and `fieldId`/`field_id`, so an agent can call it. [[lat.md/weather#Work windows]] [[lat.md/tool-domains#Schema fallbacks]]
- `assessWorkWindow` (`src/farmbench/engine/work-windows.ts:101-138`) genuinely combines cached smoke/lightning flags with a caller-supplied `trafficable` boolean (default `true`). It returns per-category `status: open|marginal|closed` and reasons such as `lightning`, `trafficability`, `smoke:<n>` (`:115-137`). The `read` action passes `field?.trafficable ?? true` (`registry/work-windows.ts:44`), so a field the agronomy pass marked unfit does close the `outdoor` window.
- `workWindowForDay` derives smoke index and lightning from the isolated `weather.ops` stream (`work-windows.ts:45-66`), and `advanceWorkWindowNight` caches them when the seam exists (`:87-98`). The nightly call is wired in the owner-only-safe domain pass helper (`labor-system.ts:67`, `:553`). [[lat.md/machinery-labor#Labor]]
- `workWindowAlerts` feeds `buildObservation` (`observe.ts:157`, `:961`) and emits high-severity smoke and lightning alerts (`work-windows.ts:141-172`).

## What is broken or missing for an AI agent

- **The tool is advisory/read-only (F-05).** `manage_work_windows read` returns `state` unchanged (`registry/work-windows.ts:46`); `assessWorkWindow` has no scheduler caller. No work order is refused, rescheduled, or paused because a work window says `closed`. [[lat.md/weather#Work windows]]
- **Trafficability closes only `outdoor`.** In `assessWorkWindow`, the `spray` and `harvest` statuses depend only on smoke/lightning (`:116-123`); only `outdoor` consults `!trafficable` (`:124-136`). A saturated field still reports `harvest: open` and `spray: open` from this tool, which contradicts the hard gates in the planting/harvest work-order tools (stage 2). An agent trusting the window read would be misled.
- **No trafficability alert.** `workWindowAlerts` emits no `trafficability` reason (`:141-172`) even though `assessWorkWindow` can produce one. The closed window is invisible in the observation alert stream.
- **Seed mismatch.** `enableWorkWindows` seeds smoke/lightning with the hardcoded string `'farmbench'` (`work-windows.ts:69-84`, seed at `:77`), while `advanceWorkWindowNight` uses the real run seed (`:87-98`). Enabling the seam therefore does not make flags seed-addressable as [[lat.md/simulation#Determinism]] promises.
- **`rest_until_fit` is not a fit-wait tool (F-06).** It is not a registered tool in the registry; it is a dispatcher special case (`src/farmbench/runner/dispatcher.ts:1263-1290`) that reads `ownerRecoveryGuidance`, takes `recoveryNights` from `owner.recoveryDaysRemaining` (`:1264-1267`), and sleeps 2–30 nights with `interrupt:'critical'`. It never reads field soil or `trafficable`. A field-access-smart agent who calls it to wait out mud will instead wait out an owner injury (or two days), with no soil condition checked. The name is actively misleading.
- **No intra-day refresh.** `advanceWorkWindowNight` only updates the cached day on Night (`labor-system.ts:553`), so the read is a daily snapshot rather than live conditions.

## How to fix

- Make `assessWorkWindow` the single source of truth for fit gating: call it from the scheduler and from planting/harvest order creation, and have it consult live `isTrafficable(field.soil)` rather than only a stale boolean. Apply `closed` to *all* categories whose work touches the field, not just `outdoor`.
- Add `trafficability` to `workWindowAlerts` with `enablingTool:'manage_work_windows'`, and pass `context.seed` into `enableWorkWindows` instead of the `'farmbench'` literal.
- Rename the dispatcher sleep primitive to `rest_until_owner_fit` (or repoint it), and add a real `wait_for_fit`/`rest_until_field_fit` tool that sleeps in bounded steps until `isTrafficable` is true for a named field, returning the field's reason and the day it reopened. [[lat.md/tools#Observations]]

## Evidence

Source-verified: `registry/work-windows.ts:18-62`; `work-windows.ts:45-66,69-84,87-98,101-138,141-172`; `labor-system.ts:67,553`; `observe.ts:157,961`; `dispatcher.ts:1263-1290`; `input-schema-fallbacks.json`; `scheduler/index.ts:525`. No runtime probe (EIO/no `bun`), see folder README.
