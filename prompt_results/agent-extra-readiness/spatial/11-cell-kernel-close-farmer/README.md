# The cell-kernel-close farmer

Audit of whether the live `closeDayCell` kernel closes `q_day` at Night with product-of-quality sensitivities and a zero-GDD thermal fallback, and whether that close is observable and reachable through the public tool surface.

Audited against the current tree on 2026-12-29 for `prompts/extra-prompts/spatial/11-cell-kernel-close-farmer.md`.

## Verdict

**Pass — enforced.** All eight findings from the 2026-12-29 audit are implemented and verified on 2027-01-01.

- **Live close is correct and single-sourced:** `closeDayCell` (`kernels.ts:356`) delegates the geometric blend to `qDayForCell` with `DEFAULT_SENSITIVITIES` (sums to 1), zero-GDD nights use the unweighted thermal mean, and accumulators/weights/dirty bits are cleared after the close.
- **Observability is on the tool surface:** `get_grid_status` reads the session's own `gridWorld` via `lastGridTickStats(world)`, publishes a bounded `dayClose` receipt (`zeroGdd`, `thermalFallbackCells`, `cellsClosed`, six channel means, `channelsByZone`) and `qualityByZone`; `get_field_status` publishes the same receipt per field. `GridFieldStats.lastNightClosed` is carried at all Night `stats.push` sites.
- **Evidence is enforced by tests:** `grid-tick-wiring.test.ts` (20/20), `grid-day-close-receipt.test.ts` (5/5), `grid-harvest-settlement.test.ts` (1/1), `cross-session-cache-isolation.test.ts` (6/6) and `zone-rollup-readiness.test.ts` (5/5) all pass. Settlement reads the closed raster (`state.gridQuality`), and a lowered zone `q_day` is proven to lower harvested lot value and NAV.
- **Docs match code:** `lat.md/spatial-realism.md#Grid truth` (realism-only, grid on for the opening field), `lat.md/spatial-internals.md#Cell kernels` (close delegates to `qDayForCell`) and `lat.md/validity.md` (~2 s 1 m Night tick; `cellM 5/10` lever). Wall cost is documented in `get_grid_status`/`configure_field_grid` descriptions.
- **Known limitation (unchanged):** no full 365-day live dispatcher run was executed here (the 161,800-cell 1 m field costs tens of seconds per day); year-scale acceptance rests on the focused harvest-settlement test plus source verification. `tests/unit/engine/enh-slice-02b.test.ts` "nutrient raster pools" is a pre-existing stale-fixture failure outside these findings.

Original audit context (2026-12-29) is retained in the stage docs and `verification.md`; see `findings-and-fixes.md#Implementation status (2027-01-01)` for the per-finding fix table and test evidence.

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
