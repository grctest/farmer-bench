# nuisance-complaint-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**The six-kind complaint taxonomy, real standing mutation, economics feed-through, sensitive-neighbour proximity and wildlife alerts are live in current source; per-neighbour observation history stays resolved. Three Low gaps remain: the standing price lever is neighbour-gated only, odour/noise/trespass target the first neighbour, and a fixed 7-day dedup collapses repeat nuisances.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: neighbour nuisance complaints

## Design docs read first

`lat.md/community-welfare.md` — Community standing and neighbour relations. `lat.md/environmental-systems.md` — Waste handling and nuisance sources. `lat.md/compliance-trade.md` — Complaint consequences and market terms. `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — community and events tool groups, schema fallbacks. root `README.md`.

## Key source symbols (source-verified)

- community.ts#COMMUNITY_COMPLAINT_KINDS (:116), #applyCommunityComplaintEvents (:1196), #recordNeighbourComplaint (:549), #adjustNeighbourStanding (:494), #communityStandingMultiplier (:136), #nearestSensitiveNeighbour (:725)
- community.ts#DRIFT_KIND_MAX_DISTANCE_KM (:576), #WATER_SETBACK_MIN_DISTANCE_M (:626), #WATER_SETBACK_NEIGHBOUR_ID (:625)
- reputation.ts#regulatorStandingView (:434); wildlife.ts#wildlifeAlerts (:749)
- works with finance/lifecycle-night.ts:24 (complaints applied at Night)

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Taxonomy](stage-2-taxonomy.md) · 3. [Recording](stage-3-recording.md) · 4. [Standing](stage-4-standing.md) · 5. [Proximity](stage-5-proximity.md) · 6. [Price And Terms](stage-6-price-and-terms.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 3 (3 Low); 1 resolved since the prior audit

1. **Low** — Standing price lever is neighbour-gated only.
2. **Low** — Odour/noise/trespass target the first neighbour.
3. **Low** — Fixed 7-day dedup collapses repeat nuisances.
- **Resolved:** Per-neighbour observation history.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
