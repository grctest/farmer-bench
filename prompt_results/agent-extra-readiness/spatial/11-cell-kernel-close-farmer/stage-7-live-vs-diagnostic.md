# Stage 7 — Live versus diagnostic

Confirm settlement reads the live `q_day` raster, not the diagnostic recomputed from stale tick
samples.

**Verdict: Functional.** Settlement consumes `state.gridQuality`, written from the closed
`qDay` raster at Night. The diagnostic `qDayForCell` has no live caller at all.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `qDayForCell` (`spatial-nutrients-spray-health.ts:1164-1190`), `gridQualityFactorFor` (`grid-tick.ts:230-243`). |
| Reachable | `qDayForCell`: no caller. `gridQualityFactorFor`: harvest settlement (`crop-completion-harvest.ts:426`, `crop-completion.ts:1415`) and NAV (`realism/zone-nav.ts:54`). |
| Executed | `gridQualityFactorFor` on zoned/realism harvest; `qDayForCell` never. |
| Effective | quality factor clamped to [0,1] and multiplied into stand quality. |
| Observable | per-zone qDay in NAV; field qDay in stats. |
| Settled | `state.gridQuality`. |
| Repeatable | Deterministic. |

## Stage trace

- **Tool/schema:** none.
- **Handler:** `gridQualityFactorFor`.
- **Engine mutation:** none (read).
- **Scheduler/Night caller:** Night writes `gridQuality`; settlement reads it.
- **Persisted state/invariants:** `gridQuality` is an optional extended seam.
- **Observation/alert:** `get_grid_status` stats.
- **Ledger/NAV:** harvest yield/value and `zoneCropValues`.
- **Source symbols:** `grid-tick.ts#gridQualityFactorFor`, `spatial-nutrients-spray-health.ts#qDayForCell`.
- **Evidence class:** source-verified.

`qDayForCell` uses equal `1/6` weights (`:1176`) rather than `DEFAULT_SENSITIVITIES`; because it
is never called, it cannot diverge in production, but it is a latent trap if wired later (F11-03,
re-verified in the enhancement pass; the original text cited F11-01 by mistake).
