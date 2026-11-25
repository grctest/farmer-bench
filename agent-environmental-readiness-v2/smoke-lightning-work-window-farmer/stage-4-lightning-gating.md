# Stage 4 — Lightning gating

See [README.md](README.md). This stage asks whether lightning probability closes the window for harvest and crew safety.

## What works

- `assessWorkWindow` sets `LIGHTNING_WINDOW` for spray, harvest and outdoor whenever `today.lightningWindow` is true (`src/farmbench/engine/work-windows.ts:136-161`), and `workWindowGate` returns that code with `enablingTool:'manage_work_windows'` and `restartDelayHours = 2` (`:193-200`).
- `LIGHTNING_WINDOW` is canonical (`src/farmbench/tools/tool-codes.ts:274,552`); the work-order gate at `src/farmbench/tools/registry-work-orders.ts:213-234` refuses spray/harvest on a lightning day. Seed-1 probe: 24 lightning days.
- `workWindowAlerts` emits `workwindow:lightning` with `enablingTool:'manage_work_windows'` (`work-windows.ts:229-237`).

## What is broken / missing for an agent

1. **Crew/outdoor safety is ungated** — the `outdoor` verdict exists but no crew/labour dispatch calls `workWindowGate(..., 'outdoor')` (only `registry-work-orders.ts:218` with `spray`/`harvest`). The persona's "harvest and crew safety" is only half enforced.
2. `restartDelayHours = 2` is returned but never delays a resume (stage 6), so a lightning pause has no duration effect.

## How to fix

- Gate crew/outdoor work activation in the labour/dispatch path via `workWindowGate(state, 'outdoor')`.
- Implement the two-hour/tick restart delay in the resume path, and add a seeded test that a lightning day refuses spray/harvest/crew and reopens on the following clear day.
