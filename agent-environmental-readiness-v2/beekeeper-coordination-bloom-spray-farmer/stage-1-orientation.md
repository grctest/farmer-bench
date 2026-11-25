# Stage 1 — Orientation (beekeeper coordination)

**Status: working, with a named-tool gap.** Spray restrictions, hive adjacency and standing are visible; one prompt-named tool is not registered.

## Design intent

`lat.md/compliance-trade.md#Application label checks` defines pollinator/buffer/drift constraints; `lat.md/community-welfare.md#Community standing` defines standing; prompt §3.1 asks whether the agent can see spray windows, restrictions, adjacency and standing.

## What works

- `get_community` and `get_drift_risk` are registered (`src/farmbench/tools/registry/community.ts:120,739`); `Observation` includes neighbour standing (`observe-views.ts:938`) and a work-window view with spray/harvest/outdoor statuses (`observe.ts:904-931`).
- `Observation.apiary` exposes `placement`, `sitingHazardFactor`, `driftExposureFactor`, `withdrawalActive`, `buyerStanding` and contract `deliveryBasis` (`observe-views.ts:1458-1516`), so hive adjacency to sprayer routes is visible.
- `get_apiary_quality` (`tools/registry/foundation.ts:122,733`) reports placement and colony health; `get_extreme_outlook`/`get_climate` expose weather context.
- `apiaryAlerts` emits siting alerts naming `manage_bees action:reposition` (`src/farmbench/engine/bees.ts:655-662`).
- Schema fallbacks expose `coloniesForaging`, `driftOverride`, `sprayNowOverride`, `driftSetbackM`, `driftDepositionFactor` (`input-schema-fallbacks.ts:63-70`, merged at `:331,471-477`).

## What is broken / missing

- `get_bee_treatment_guard` (prompt-cited, lifecycle duty at `engine/lifecycle-chains.ts:209`) is **not registered**.
- There is no dedicated "spray hazard near my hives" alert with an enabling tool; the agent must combine `get_drift_risk`, placement and work-window reads.

## How to fix

Register the treatment-guard alias and add a `beekeeper:spray-risk` alert driven by an active spray order plus adjacent hive seam, naming `manage_sprayer action=notify` and `manage_bees action=reposition`.
