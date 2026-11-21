# Stage 6 — Windows

**Do smoke, lightning and trafficability combine into work-window statuses that govern spray/harvest/outdoor work?**

## Intended behavior

`lat.md/weather.md#Weather and climate#Work windows` says seeded smoke and lightning flags are cached in an optional seam, exposed as a consolidated work-window read, and that `assessWorkWindow` combines smoke, lightning and field trafficability into spray/harvest/outdoor statuses; `workWindowAlerts` feeds `buildObservation` and `manage_work_windows` is the tool. The persona expects a lightning or smoke day (or a wet field) to close the relevant window and change its behaviour.

## What works now

- The seam and flags exist: `workWindowForDay` derives `smokeIndex` and `lightningWindow` on the isolated `weather.ops` stream (`src/farmbench/engine/work-windows.ts:45-66`), `enableWorkWindows` creates the seam (`:69-84`), and the night pass refreshes it for opted-in farms (`src/farmbench/engine/labor-system.ts:550`, `src/farmbench/engine/work-windows.ts:87-98`).
- `manage_work_windows` is callable with `action=enable|read` (`src/farmbench/tools/registry/work-windows.ts:18-61`). Probe: before enable, day-1 read returned all `open`; after enable it returned `marginal` with `smoke:42` for spray/harvest/outdoor; day-1 flags used the literal seed `farmbench` in `enableWorkWindows` (`src/farmbench/engine/work-windows.ts:77`).
- `assessWorkWindow` implements the intended combining logic for **outdoor** only: lightning or `!trafficable` closes it and adds a `trafficability` reason (`src/farmbench/engine/work-windows.ts:101-137`). Direct probe on a cloned non-trafficable state returned `outdoor: { status: closed, reasons: ['trafficability'] }`.
- `workWindowAlerts` emits high-severity smoke/lightning notices into `buildObservation` (`src/farmbench/engine/observe.ts:933`, `src/farmbench/engine/work-windows.ts:141-172`).

## What is broken / missing now

- **Spray and harvest ignore trafficability.** In `assessWorkWindow`, spray/harvest status is `lightning ? closed : smokeStatus` (`src/farmbench/engine/work-windows.ts:116-124`); the `trafficable` argument is used only for `outdoor` (`:125-136`). With a non-trafficable field, spray/harvest still read `open` in the probe. (CT-03)
- **No scheduler or work-order tool consults the window statuses.** Grep across `src/` finds `assessWorkWindow` used only by `src/farmbench/tools/registry/work-windows.ts:44`. Smoke/lightning/trafficability windows are advisory: a spray or harvest order can be created, activated and completed on a lightning or heavy-smoke day. (CT-03)
- **No trafficability refusal on spray orders.** `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:855-974`) never checks `field.trafficable`, unlike plant/harvest. (CT-03)
- **`FIELD_NOT_TRAFFICABLE` omits an enabling tool.** Plant/harvest refusals return `{ fieldId }` only (`src/farmbench/tools/registry-work-order-planting.ts:193`, `src/farmbench/tools/registry-work-order-harvest.ts:71`), so the agent is not told that `manage_work_windows`, `install_tile` or waiting is the remedy. (CT-03)
- **Read-before-enable is silently neutral.** With no seam, `assessWorkWindow` defaults `smoke = 0`, `lightning = false` and all statuses read `open` (`src/farmbench/engine/work-windows.ts:105-114`); an agent that never calls `enable` sees permanently clear windows and no alert. (CT-04)
- **Seed inconsistency.** `enableWorkWindows` hardcodes seed `'farmbench'` for the initial flags (`src/farmbench/engine/work-windows.ts:77`) while `advanceWorkWindowNight` uses the run seed (`:93`), so day-1 flags differ from the seeded weather the rest of the year uses. (CT-07)

## Exact fixes

1. Apply `trafficable` (or a field-specific trafficability) to `spray` and `harvest` in `src/farmbench/engine/work-windows.ts#assessWorkWindow:115-124`, mirroring the `outdoor` branch.
2. In `src/farmbench/engine/scheduler/index.ts` order-dispatch pause checks (`:382-398`, `:826-840`), add `assessWorkWindow` gating: a `closed`/`marginal` spray or harvest window pauses or delays the order with a named reason and a `set_resume_conditions` hook; at minimum surface a high-severity notice when a booked order violates a closed window.
3. Add `field.trafficable` refusal plus `enablingTool: 'manage_work_windows'` to `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:862-865`) and add `enablingTool` to the plant/harvest refusals.
4. Make `manage_work_windows action=read` return `enabled: false` and `windows: null` (or derive flags on demand with the run seed) when the seam is absent, and pass the real run seed into `enableWorkWindows` from the tool context.
5. Publish `windows` plus `reason` into `buildObservation` so text-only callers see the combined status without a second tool (stage 1).

## Status

CT-03 NEW (High), CT-04 NEW (Medium), CT-07 NEW (Low).
