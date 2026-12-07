# Stage 4 — Reopening

Does trafficability follow the retained water so field work is genuinely
delayed?

## Evidence matrix

| Link | Wired? | Source | Evidence class |
| --- | --- | --- | --- |
| Trafficability reads soil water | Yes | `src/farmbench/engine/agronomy.ts:1401-1416` | source-verified |
| Tile reopens field | Yes | `agronomy.ts:1402-1411` → `tile-drainage.ts#tileReopensField` | source-verified |
| Drainage trafficability gain | Yes | `src/farmbench/engine/tile-drainage.ts:368-380` | source-verified |
| Work windows consume trafficability | Yes | `src/farmbench/engine/work-windows.ts` (trafficable field input) | source-verified |
| Ponding observation responds to outlet management | No | `tile-drainage.ts:346-354` uses design coefficient | source-verified |

## Per-stage trace

- **Tool/schema:** field operations gated by trafficability.
- **Registration/availability:** agronomy sets `field.trafficable`.
- **Handler:** `isTrafficable` / `tileReopensField`.
- **Engine mutation:** `field.trafficable` at `agronomy.ts:1412-1416`.
- **Scheduler/Night caller:** agronomy tick.
- **Persisted state/invariants:** boolean.
- **Observation/alert:** field view.
- **Ledger/NAV:** work-window timing.
- **Source symbol:** `drainageTrafficabilityGain` (`tile-drainage.ts:368`).
- **Evidence class:** source-verified.

## Assessment

Functional for the reopen path: higher effective drainage lowers water and reopens
the field sooner. One seam: `wetSpotPondingDays` (`tile-drainage.ts:346-354`)
reads the design coefficient, not the effective one, so the ponding observation
does not reflect outlet blocking/retention (FB-CD-03).
