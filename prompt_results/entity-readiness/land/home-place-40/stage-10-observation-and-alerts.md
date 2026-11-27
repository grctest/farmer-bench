# Stage 10 — Observation and alerts

Entity: **home place 40** (`home_place_40`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: F-10.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | get_field_status/get_land_auctions exposed phase * | `tools/registry/observability.ts#get_field_status; land-auctions.ts#get_land_auctions` | source-verified | PASS |
| 2 | buildObservation, MAX_OBSERVED_NOTICES=100, NEAR_TERM_DEADLINE_DAYS=3 live | `engine/observe.ts#buildObservation; observe-views.ts#MAX_OBSERVED_NOTICES/#NEAR_TERM_DEADLINE_DAYS` | source-verified | PASS |
| 3 | Lease notice alerts and zoneBriefingAlerts live | `engine/observe-alerts.ts#514; realism/zone-observation.ts#zoneBriefingAlerts` | source-verified | PASS |
| 4 | Parcel features disclosed | `tools/registry/observability.ts#get_field_status` | source-verified | FAIL — F-10 |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: observe tools registered; buildObservation used by runner/session.
2. Schema: cursor/limit <=25 and field_ids aliases admitted.
3. Availability: phase-* readers; no prerequisites.
4. Handler: field/lot rows assembled from state and catalog context.
5. Engine mutation: none.
6. Scheduler/Night: observation built after each phase/day.
7. Observation: notices capped at 100, near-term deadlines <=3 days, enablingTool fields on rejections.
8. Ledger/NAV: none directly.
9. Invariants: notice ids deduplicated via uniqueNoticeId.

## Entity-specific notes
buy_land(home_place_40) -> ALREADY_HELD; sell_land -> VALIDATION_ERROR (not owned). home_yard is read by water-rights.ts#parcelSupportsIrrigation; shed/hopper are catalog-only labels.
Deadline and next-tool disclosure is live; parcel feature disclosure is not.

## Stage findings

- **F-10** (Medium) — Observation does not expose parcel-level features or auction soil class

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
