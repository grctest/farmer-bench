# Stage 1 — Orientation

**Question:** can the agent see calendar day/season, predator band, exposure, and housing/hygiene status ahead of losses?

**Design intent:** `lat.md/events-markets.md#Events` stages fox raids/wildlife; `lat.md/community-welfare.md#Housing and pasture` sets housing predation bands; `lat.md/livestock-systems.md#Predation and barn hygiene` publishes the tool group.

**Source-verified surfaces (no runtime probe run):**
- `get_observation` / `buildObservation` emits `clock.day` and per-herd `predationRiskBand` (`observe.ts:911`; `observe-views.ts:2200-2211`).
- `src/farmbench/tools/registry/predation.ts:119-127` — `manage_predation action=risk` returns `predationRiskView(state, seed)` with `nightlyRiskPct`, `predatorId`, `peakDay`, `daysToPeak`, controls, guardian efficacy, uncollected carcasses (`predation.ts:440-464`).
- `manage_predation action=status` reports events, controls, disposal method, `beddingConditionPct`, `pestCount`, `lastHygieneDay`, plus `predationAlerts` with enabling tools (`registry/predation.ts:136-160`).
- `get_climate`/`get_events` expose the event calendar; `get_herd_status` exposes housing kind and exposure.

**Assessment:** The correct forward risk is available **on demand** through `manage_predation action=risk`, and hygiene status through `status`. However the passive `predationRiskBand` in observation is computed from `herd.predation.events.length` — historical events, not the seasonal band — so an agent that only reads `get_observation` sees `low` right before fox season peaks. See F1.

**Fix:** make the observed band call `predationRiskView` (or `predationRisk`) and map `nightlyRiskPct` to bands.
