# Stage 3 — Smoke gating

See [README.md](README.md). This stage asks whether a seeded smoke restriction actually blocks spray and outdoor work when the index is high. **Works for spray/harvest, partial for outdoor.**

## What works

- `assessWorkWindow` marks spray/harvest `closed` and emits `SMOKE_RESTRICTED` when `smokeIndex >= 55` (`src/farmbench/engine/work-windows.ts:129-153`); the `outdoor` verdict also closes on smoke (`:157-169`).
- `workWindowGate` (`:183-201`) is called for spray and harvest work orders at `src/farmbench/tools/registry-work-orders.ts:213-234`, which returns the gate's code with `fieldId`, `day`, `restartDelayHours`, `enablingTool` and refuses the order when `code !== 'OK'`. `SMOKE_RESTRICTED` is a canonical tool code (`src/farmbench/tools/tool-codes.ts:338,555`).
- [[lat.md/tool-domains#Work-order tools]] now has a real domain rejection backed by the verdict; the prior audit's "advisory-only" finding is resolved.
- `workWindowAlerts` emits a high-severity `workwindow:smoke` alert with an enabling tool (`work-windows.ts:220-228`) and reaches `buildObservation`.

## What is broken / missing for an agent

1. The `outdoor` verdict is **not** wired into crew/labour work creation — only `spray` and `harvest` operations are gated at `registry-work-orders.ts:213-214`. A high-smoke day still allows crew tasks to be scheduled.
2. No documented override path exists for smoke (unlike `frostOverride`), so an agent that must spray cannot express a conscious risk acceptance.

## How to fix

- Route crew/outdoor work creation through `workWindowGate(state, 'outdoor', ...)` with a canonical code; add a `smokeOverride` mirrored on `frostOverride` with logged consent if the product decision permits.
- Add a seeded test that smoke ≥ 55 refuses spray/harvest and crew work, and that an open day re-allows them.
