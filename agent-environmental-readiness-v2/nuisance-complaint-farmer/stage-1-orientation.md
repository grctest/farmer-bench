# Stage 1 — Orientation (nuisance-complaint farmer)

## Design intent

`lat.md/community-welfare.md#Community standing` and `lat.md/tool-catalog.md#Info, compliance, and systems` require the agent to see neighbour standing, complaint history and sensitive neighbours before managing nuisance.

## Exposed / reachable / functional

- `buildObservationContext` (`src/farmbench/engine/observe-views.ts#buildObservationContext:909-944`) publishes `externalities.communityConduct = communityConductScore(state)` (`:931`) and a `neighbours` slice with `id`, `distanceKm`, `bearing`, `sensitiveCrop`, `standing` (`:938-944`). `wildlifeAlerts` is aggregated into observation tail (`observe-views.ts:197,1761`).
- `communityAlerts(state)` (`engine/community.ts:884-916`) maps `COMMUNITY_COMPLAINT`, `COMPLAINT_*`, `CROP_DAMAGE_COMPLAINT`, `SECURITY_ALARM_COMPLAINT`, `SPRAY_DRIFT_COMPLAINT` notices into alerts with neighbour-specific messages and `enablingTool:'respond_to_complaint'`.
- Dedicated read tools expose full detail: `get_community` and `get_reputation` (`tools/registry/community.ts:120,80`); `communityReport` (`:196-231`) includes each neighbour's standing, band, complaint count, distance, bearing, sensitiveCrop and waterBody; `get_drift_risk` (`:739-766`) adds continuous proximity risk.
- Schemas are enabling: `input-schema-fallbacks.json` exposes `neighbourId` for `file_complaint`/`trade_with_neighbour`, `complaintId`/`kind` for `respond_to_complaint`, `fieldId`/`windMs`/`windDirectionDeg` for `get_drift_risk`.

## Broken / missing for an AI agent

- `complaintChain` / `communityObservationBlock` (`community.ts:599-685`) — the structured complaint history with `kind`, `source`, `standingDelta` — has **no caller** (`communityObservationBlock` is defined but never invoked). So the day observation gives a conduct number and alert strings, but not a per-kind history ledger; the agent must call `get_community` to see complaint counts/kinds. Low-to-Medium.
- `get_community`'s fallback entry lacks `neighbourId`/`complaintId` keys (generic fallback + COMMON keys), but it is a whole-community read so no per-neighbour argument is needed; no block.

## How to fix

Add `communityObservationBlock(state)` to `buildObservationContext` so the per-kind complaint chain (with `standingDelta` and source) is visible alongside `communityConduct`, and give its alerts explicit `complaintId` values that `respond_to_complaint` can consume directly.
