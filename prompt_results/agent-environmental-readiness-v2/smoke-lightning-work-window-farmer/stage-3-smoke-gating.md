# Stage 3 — Smoke gating: does a seeded smoke restriction block spray and outdoor work?

Purpose: verify the smoke index actually refuses work at creation and on resume. **Verdict: spray/harvest creation and paused-order resume are gated; new outdoor/crew orders are not.**

## Design intent

`lat.md/weather.md#Weather and climate#Work windows`:53-55 documents the `SMOKE_RESTRICT_INDEX` (55) threshold, the `SMOKE_RESTRICTED` code and the `manage_work_windows` enabling tool. `lat.md/tool-domains.md#Work-order tools`:41 covers creation routes.

## Source verification

- `work-windows.ts:129-140,148-153` smoke ≥55 yields `status:'closed'` and code `SMOKE_RESTRICTED` for spray and harvest `[source-verified]`.
- `tools/registry-work-orders.ts:415-436` gates *only* `spray` and `harvest` operations at creation; other operations pass with no work-window check `[source-verified]`.
- `engine/scheduler/carry-over.ts:535-553` holds a paused order on `SMOKE_RESTRICTED` with the enabling tool and restart delay `[source-verified]`.
- `tools/registry/info-advice.ts:108` and `tools/registry/scheduler.ts:1358` expose the `outdoor` gate as advisory data only `[source-verified]`.

## What works

On a smoke-restricted day, creating a spray or harvest order returns `SMOKE_RESTRICTED` with the cached day, a 2 h-or-0 restart delay and `enablingTool`; a paused order is held rather than silently resumed. The smoke draw is genuinely seeded and stream-isolated.

## What is broken or missing for an AI agent

- **H1:** an outdoor/crew work order created fresh never reaches `workWindowGate` because `windowOperation` is `undefined` for anything but spray/harvest (`registry-work-orders.ts:415-416`). The `outdoor` verdict exists but is only surfaced in reads `[source-verified]`.
- **M5:** harvest's smoke verdict inherits spray's object and ignores trafficability (`work-windows.ts:154-156`) `[source-verified]`.
- **M3:** if the agronomic window has closed, the smoke hold is preempted by a `WEATHER_WINDOW_CLOSED` cancel (`carry-over.ts:527-534` before `:535`) `[source-verified]`.

## How to fix

Extend `windowOperation` to outdoor/crew operations using `workWindowGate(state, 'outdoor', ...)`; give harvest its own assessment; order the smoke hold before the agronomic cancel. See `findings-and-fixes.md` H1, M5, M3.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
