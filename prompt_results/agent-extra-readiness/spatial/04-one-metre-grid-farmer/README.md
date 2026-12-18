# One-metre-grid farmer — agent-readiness audit

**Lens:** a 1 m grid allocates rasters, ticks 1460 times and degrades visibly past the mask cap.

**Persona:** an AI agent playing a fixed-seed (`--seed 1`) 365-day season through the public tool registry,
whose entire edge is grid truth at 1 m. No live model provider was invoked and no runtime dispatcher probe
was executed (operator constraint); every claim below is derived from current source and non-test `lat.md`
docs read in this checkout.

**Verdict: READY-WITH-GAPS.** The 1 m raster world is real and live: `SPATIAL_DEFAULTS` pins `cellM: 1`,
the opening farm carries `gridRef` + zones, `ensureFieldGrid` allocates 161,800 Float32 cells per field on
the first live tick, `cellRngIndex` addresses draws stably, and the agronomy system calls
`applyGridTickToState` on every one of the 4 × 365 = 1,460 phase ticks, feeding closed `q_day` into harvest
settlement. The cap-fallback *engine* path also works and is unit-tested. But the **agent cannot reach it**:
work-order coverage defaults to 10 m and `cellM` is absent from every public tool schema, so on the 40-acre
starting field the coverage mask is ~1,681 cells — 60× below the 100,000-cell cap — and the run-cap of 512
runs is likewise unreachable. Zone truth also uses row strips while coverage uses column slices on a
synthesized square grid, and `get_zone_detail` labels every field cell as the requested zone. The headline
"degrades visibly past the mask cap" is therefore a dead seam through the public surface.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_grid_status` exposes `cellM`/geometry/LOD; live raster bytes stay internal. |
| 2 | Geometry | [02-geometry.md](02-geometry.md) | `ceil` rows/cols, 64×64-cell chunks, 161,800 cells for the opening field. |
| 3 | Allocation | [03-allocation.md](03-allocation.md) | `allocFieldGrid` is live via `ensureFieldGrid` and snapshot restore, not tests-only. |
| 4 | Deterministic addressing | [04-deterministic-addressing.md](04-deterministic-addressing.md) | Chunk-local offset salted per layer-use; layout-independent. |
| 5 | Tick cadence | [05-tick-cadence.md](05-tick-cadence.md) | Agronomy tick calls the grid each phase; 1,460 invocations/year. |
| 6 | Coverage cap | [06-coverage-cap.md](06-coverage-cap.md) | Engine fallback works; the agent cannot set `cellM: 1`, so the cap never fires. |
| 7 | Visible degradation | [07-visible-degradation.md](07-visible-degradation.md) | `coverageNote` notice + LOD notice exist but are split channels. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | `q_day` reaches NAV via harvest; zone cell views are wrong. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol fixes,
and the "Resolved since prior audit" comparison.

## Evidence labels

- **source-verified** — read in this checkout; every item cites a file/symbol and live-caller chain.
- **committed-artifact** — documented in a non-test `lat.md` doc or asserted by an existing (unrun) test file.
- **runtime-probed** — none. The fixed-seed dispatcher probe was deliberately skipped; no tests,
  scripts or model provider were executed.
- **historical** — prior report in this folder, used only as a lead and re-verified from source.

## Scope guardrails observed

Home life, succession, LOD coarsening policy, snapshot replay and herd sharding were not audited except where
the 1 m grid directly changes them (LOD notice, snapshot restore allocation).
