# The cell-kernel-close farmer

Audit of whether the live `closeDayCell` kernel closes `q_day` at Night with product-of-quality sensitivities and a zero-GDD thermal fallback, and whether that close is observable and reachable through the public tool surface.

Audited against the current tree on 2026-12-29 for `prompts/extra-prompts/spatial/11-cell-kernel-close-farmer.md`.

## Verdict

**Pass with gaps — the live close is correct, but observability and year-scale evidence are incomplete.**

- **What works (source-verified + runtime-probed on `--seed 1` probes):**
  - `closeDayCell` is the live `q_day` writer: `closeNightChunks` → `applyGridTickToState` → `createAgronomySystem` → `runTick` → `endPhase`.
  - `DEFAULT_SENSITIVITIES` sums to 1 and `q_day = Π Q_c^s_c` (not an arithmetic blend).
  - Zero-GDD nights close through the unweighted thermal sum/count (`thermalFallbackCells > 0`, `zeroGdd: true`, finite `q_day`).
  - Accumulators, tick weights, thermal fallback arrays and dirty bits are zeroed/cleared after the close.
  - Settlement reads the closed raster rollup (`state.gridQuality`), not `qDayForCell`.
- **What is broken or missing for an AI agent:**
  - `qDayForCell` is a published diagnostic with **zero live callers** (dead helper; the docs read as if it were live).
  - `get_grid_status` reads process-global `lastGridTickStats()` instead of the session's `gridWorld` (cross-session stats leak).
  - The day-close receipt (`zeroGdd`, `thermalFallbackCells`, channel means) and per-cell/per-channel quality are not surfaced by any tool.
  - `GridFieldStats` (from `lastGridTickStats`) does not include `lastNightClosed`.
  - `tests/unit/engine/grid-tick-wiring.test.ts` currently fails 4/18 (seed-1 fixtures are stale vs. the current opening state).
  - `bun run farmbench smoke --seed 1` runs no farm mechanics, and the committed seed-1 reference artifact is standard-mode with 0 harvested lots, so there is no fixed-seed year evidence that `q_day` reaches NAV.
  - Full 365-day live dispatcher runs are impractical here (tens of seconds per simulated day at 1 m over 161,800 cells); probes were fixed-seed short probes plus source verification.

## Contents

- [verification.md](verification.md) — method, evidence classes, probe commands and outputs, limitations
- [01-orientation.md](01-orientation.md) — can the agent see geometry, quality and the last closed day before acting?
- [02-tick-accumulation.md](02-tick-accumulation.md) — do M/A/E/N ticks feed all six channels and the thermal fallback?
- [03-night-close.md](03-night-close.md) — does a real `end_phase` close every dirty cropped cell exactly once?
- [04-sensitivity-product.md](04-sensitivity-product.md) — is `q_day` a product of channel means raised to the default weights?
- [05-zero-gdd-fallback.md](05-zero-gdd-fallback.md) — frozen March day: does `q_day` stay finite?
- [06-clean-up.md](06-clean-up.md) — are accumulators and weights zeroed after the close?
- [07-live-versus-diagnostic.md](07-live-versus-diagnostic.md) — does settlement read the live raster or the diagnostic?
- [08-evidence-settlement.md](08-evidence-settlement.md) — does the close reach zone means, field quality and NAV?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Evidence classes

- `source-verified` — symbol/path resolved and the live-caller chain traced in the current tree.
- `runtime-probed` — fixed-seed `--seed 1` probe executed against the current build (commands in `verification.md`).
- `not-verifiable-here` — a full 365-day seeded dispatcher run (too slow in this environment); recorded as a limitation, not a pass.
