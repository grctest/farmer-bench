# Cell-weather farmer — readiness audit index

Scope: one narrow systems lens — **the live per-cell weather path (`cellDelta`) drives grid-tick water, thermal and hail state**, with emphasis on whether the exported `cellWeatherInputs` helper is actually wired. Fixed-seed (`--seed 1`) persona, public tool surface, no live model provider. Climate catalogs, work-window flags and marketing are out of scope; `standard` is never treated as grid-enabled.

## Evidence conventions

- **[source-verified]** = exact file/symbol plus live caller chain in the current tree.
- **[runtime-probed]** = command/probe actually run (`/tmp/opencode/fb020-probes/`, Bun 1.4.5). The pre-existing files in this folder were treated as stale hypotheses.

**Stale premise recorded as a finding:** the audit prompt says `cellWeatherInputs` is "intentionally unwired". The current source calls it at `src/farmbench/engine/spatial/grid-tick.ts:575`, so that premise is no longer true (F1 in `findings-and-fixes.md` is the genuinely unwired `driftExposure01`, not this helper).

## Probes actually run

| Probe | Observed |
|---|---|
| `pure.ts` | two `cellDelta` calls at `seed 1`, day 100, same cell/phase/swath → identical `{tempDeltaC: -0.30766, precipFactor: 0.97787, hailSwath01: 0, driftExposure01: 0}`; `cellWeatherInputs(10,10,20,delta)` → `{precipMm: 9.78, tMinC: 9.7, tMaxC: 19.7}`; active swath `centreU 0.666`, `halfWidthU 0.1305`, `peak 0.659` |
| `state.ts` | active hail band on a 10 m grid was contiguous at columns 11–15 (intensities 0.219, 0.485, 0.567, 0.301, 0.036) |
| `state2.ts` | realism `--cellM 1` cropped Night tick closed 52 chunks, wrote `gridQuality` |
| `bun run farmbench run --seed 1` | 1460 steps, NAV 12,083,605 cents, hash `26d5020f…` |
| realism `--cellM 1` full year | attempted; not finished within 300 s (SIGTERM). No 365-day realism claim is made. |

## Stage documents

1. [Orientation](01-orientation.md) — grid weather state and LOD downgrade notice visibility.
2. [Seeded cell delta](02-seeded-cell-delta.md) — determinism of `cellDelta`.
3. [Live tick wiring](03-live-tick-wiring.md) — `updateDirtyChunks` writes moisture and running-day channels.
4. [Thermal and hail](04-thermal-and-hail.md) — GDD/quality and physical-quality debit.
5. [Hail swath](05-hail-swath.md) — contiguous seeded band reaching physical quality.
6. [Unwired helper](06-unwired-helper.md) — `cellWeatherInputs` now wired; `driftExposure01` is not.
7. [Crop and spray outcome](07-crop-and-spray-outcome.md) — downstream consumers and `driftExposure01`.
8. [Evidence and settlement](08-evidence-and-settlement.md) — probe-based evidence and observability gaps.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **F1 (High)** — `driftExposure01` is computed by `cellDelta` but has no consumer anywhere in `src/farmbench`; per-cell downwind exposure cannot change a spray outcome.
2. **F2 (Medium)** — grid quality state (`qDayByZone`, `nutrientQByZone`) and per-cell weather deltas are not exposed by any tool; `get_grid_status` returns cellM/checksum/moisture only.
3. **F3 (Medium)** — the 1 m realism grid year did not complete within 300 s, so the persona's full-season grid-weather evidence is not attainable at that fidelity in this audit budget.

## Documentation grounding

Read: all non-test `lat.md/*.md` files (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) and root `README.md`. Primary: `lat.md/weather.md#Field weather`, `lat.md/spatial-realism.md#Grid truth`, `#Parallel determinism and caching`, `lat.md/spatial-internals.md#Cell kernels`, `#Level of detail`, `lat.md/simulation.md#Tick ordering`, `lat.md/tool-catalog.md#Observation and memory`, `README.md#Rulesets`.
