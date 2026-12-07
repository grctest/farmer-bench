# Gate 7 — Recoverable at real cost

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Recovery | Reach | Bounded / once-only | Evidence |
|---|---|---|---|
| Late termination | `terminate_intercrop` after 30 days | Once per stand (`terminatedYearIndex`) | `intercropping.ts:443`, `:450` |
| Mowing | `till`/termination work order | Once | `registry-work-orders.ts:197` |
| Grazing | `graze_cover_crop` with herd and residual | Capped at 8 bouts | `intercropping.ts:90` |
| Residue management | termination returns 60% biomass to residue | Once | `crop-operations.ts:1449` |
| Re-seed | `plant_intercrop` after termination | Requires prior termination | `intercropping.ts:176` |

Recovery is bounded and charged; no path grants the service credit twice.
**Verdict: pass (source-verified; not re-probed).**
