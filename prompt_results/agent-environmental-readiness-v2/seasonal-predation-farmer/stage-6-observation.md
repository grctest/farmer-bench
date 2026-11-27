# Stage 6 — Observation

**Question:** do risk bands, introductions and hygiene alerts surface before losses?

**Source-verified findings:**
- `src/farmbench/engine/observe-views.ts:2200-2211` computes `predationRiskBand` from `herd.predation.events.length`: `≥3 → high`, `≥1 → medium`, else `low`. This is a **count of past events**, not the forward seasonal `predationRisk` used by the Night roll.
- `src/farmbench/engine/predation.ts:440-464` already provides the correct `predationRiskView` (`nightlyRiskPct`, `peakDay`, `daysToPeak`) and `predationRisk` (`:364`) is the shared authority — but `observe-views.ts` does not import/call either.
- `src/farmbench/tools/registry/predation.ts:119-127` exposes `manage_predation action=risk` with the forward view; `src/farmbench/tools/registry/foundation.ts:492-496` separately computes an event-count band for `get_herd_status` — a second, divergent projection.
- `predationAlerts` (`predation.ts:739+`) and `manage_predation action=status` surface hygiene and event follow-up after the fact.

**Assessment (HIGH):** The passive band is reactive, so an agent relying on `get_observation` learns of risk only after kills have accrued. The correct forward signal is reachable only by an explicit, non-obvious tool call. This is the central readiness defect for this lens.

**Fix:** in `observe-views.ts`, replace the event-count band with `predationRiskView(state, seed)` mapping `nightlyRiskPct` to `high/medium/low`, and add `daysToPeak` plus active `fox_raid`/`wildlife` flags. Make `foundation.ts` reuse it.
