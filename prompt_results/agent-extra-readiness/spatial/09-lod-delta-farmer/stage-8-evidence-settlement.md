# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that LOD coarsening is bounded,
warned and replayable, or are the helpers advisory-only?

**Verdict: Partially functional.** Delta replay is live and settled into persistence. LOD
coarsening is wired into allocation and warning, but under the default cap it is never
exercised by a normal season, and the reuse guard can discard raster progress when it is.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | LOD via `get_grid_status`; deltas via snapshot layer checksums. |
| Reachable | `applyGridTickToState` runs every tick; persistence on every phase snapshot. |
| Executed | Delta path yes; LOD downgrade only with large fields or tight caps. |
| Effective | Warning is agent-visible; coarsened rasters still close and settle quality. |
| Observable | `qDayByZone`/`fieldQDay` stats, LOD notice, persisted delta checksums. |
| Settled | `gridQuality` seam feeds `gridQualityFactorFor` in harvest settlement
  (`crop-completion-harvest.ts:426`) and NAV (`realism/zone-nav.ts:54`). |
| Repeatable | Yes. |

## Stage trace

- **Tool/schema:** `get_grid_status`.
- **Handler:** `applyGridTickToState` + persistence.
- **Engine mutation:** grid rasters, `gridQuality` state, grid snapshots.
- **Scheduler/Night caller:** Night close `closeNightChunks` (`grid-tick.ts:885-1008`) inside
  the agronomy tail.
- **Persisted state/invariants:** `GridTickSnapshot`, delta records.
- **Observation/alert:** LOD notice, per-zone qDay.
- **Ledger/NAV:** closed `q_day` multiplies stand quality at harvest
  (`crop-completion-harvest.ts:423-441`) and per-zone NAV (`zone-nav.ts:38-68`).
- **Source symbols:** `grid-tick.ts#applyGridTickToState`, `grid-tick.ts#gridQualityFactorFor`.
- **Evidence class:** source-verified; runtime not re-probed.

The helpers named by the docs split into live (`decideLOD`, `estimateGridMB`, `enforceLOD` under
strict, `encodeDelta`, `decodeDelta`) and advisory-only (`computeDirtyChunks`,
`lodEstimateParityNote`, `resampleFieldGridToCellM`). See findings.
