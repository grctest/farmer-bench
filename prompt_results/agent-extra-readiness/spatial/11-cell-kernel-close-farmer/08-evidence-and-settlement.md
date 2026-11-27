# 8 — Evidence and settlement

The kernel close is runtime-proven at the arithmetic level and wired into settlement; the seeded field-level effect on NAV is source-verified, not directly probed.

- `[PROBE]` Kernel-level evidence: sensitivities sum 1; zero-GDD product finite (`0.225067289061092`) vs arithmetic `0.745`; with-GDD `0.2969780683723206`; no-samples `0`; `qDayForCell` diagnostic value `0.9121587193141124`. Seed-1 realism `endPhase` produced `lastGridTickStats()` for `F-001` and changed `stateHash`. `bun test tests/unit/engine/grid-tick-wiring.test.ts` passed 17/17 (8,246 expects).
- `[PROBE]` Not run: a full 365-day realism year measuring zone means → `gridQualityFactorFor` → field quality → NAV delta from closed q_day. The chain is source-verified (`grid-tick.ts:788,871-877` → `crop-completion.ts:1297,1503` → `scoring.ts`), so "the closed q_day reaches NAV" is a source claim, not a runtime measurement in this audit.
- `[SOURCE]` `lat.md/spatial-realism.md#Grid truth:21` says closed quality reaches scoring through `gridQualityFactorFor`; that is true via crop valuation rather than a direct call from `scoring.ts` — a subtle doc/symbol nuance.
- `[SOURCE]` `get_grid_status` (`tools/registry/grid.ts:78-183`) exposes `liveGrid.checksum` but not `lastNightClosed` or q-day means, so an agent cannot confirm the close from its briefing before `end_phase`.

**Works:** live kernel, product sensitivities, zero-GDD fallback, clean-up, and settlement wiring. **Broken for an agent:** q-day telemetry is not observable, and full-season NAV impact is not publicly probeable. **Fix:** expose the `GridFieldStats` fields in observation/tools, add a read-only `verify_night_close` tool, and publish a seeded 365-day q-day-to-NAV delta in validity evidence.
