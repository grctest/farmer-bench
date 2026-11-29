# Nuisance-complaint farmer — agentic readiness audit (v2, current-source re-run)

## Verdict

**Full six-kind taxonomy, tool-boundary validation, real complaint recording with bounded standing mutation, Night-event and causal-signal wiring, wildlife alerts, NAV book adjustment, per-neighbour observation and a standing-priced lens are live; three Low gaps remain.** The economic reach of standing is narrow: `communityStandingMultiplier` is applied only when a neighbour is selected for a bushel spot sale (`community.ts` tool `:858`), and the generic spot/elevator outlet in `markets.ts` ignores standing. The prior "no per-neighbour history in observation" item remains resolved.

Evidence labels: **source-verified** (current `src/` / `lat.md` reads), **runtime-probed** (prior read-only multiplier probe, source-reverified), **committed-artifact** (lens registration). No live provider; no files outside the assigned folder modified.

## Lens

Neighbour nuisance complaints only: does the full taxonomy have real economic consequences or is it advisory? Out of scope: spray chemistry, nutrient math and herd output except where a nuisance decision changes them.

## Design docs read first

`lat.md/community-welfare.md`, `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `community.ts#COMMUNITY_COMPLAINT_KINDS` (`:109`), `#applyCommunityComplaintEvents` (`:1100-1150`, first-neighbour fallback ~`:1110`, 7-day dedup ~`:1141`), `#recordNeighbourComplaint`, `#adjustNeighbourStanding`, `#communityStandingMultiplier` (`:129`), `#communityTermsMultiplier` (`:137`), `#averageCommunityStanding` (`:298`), `#nearestSensitiveNeighbour` (`:612`), `#communityStandingNavHint` (`:1223`).
- `tools/registry/community.ts:123` (terms multiplier), `:858` (neighbour-gated spot sale), `:1388-1393` (kind validation).
- `wildlife.ts#wildlifeAlerts` (`:749`); `engine/markets.ts` has no community-standing multiplier.
- `observe-views.ts:1125-1135` publishes a neighbours array with `lastInteractionDay` and complaint chain (resolved item).
- `runner/lifecycle-drivers-environmental.ts:1025-1027` registers `neighbourLens('nuisance-complaint-farmer', 'neighbour standing', 95, 15, …)`.

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Taxonomy](stage-2-taxonomy.md) · 3. [Recording](stage-3-recording.md) · 4. [Standing](stage-4-standing.md) · 5. [Proximity](stage-5-proximity.md) · 6. [Price and terms](stage-6-price-and-terms.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 3 (all Low); 1 prior item remains resolved

1. **Low** — standing price lever only on neighbour-gated spot sales (`community.ts` tool `:858`; `markets.ts` ignores standing).
2. **Low** — odour/noise/trespass target the first neighbour (`community.ts:1110`).
3. **Low** — 7-day causal dedup collapses repeat nuisances (`:1141`).
- **Resolved:** no per-neighbour history in observation (`observe-views.ts:1125-1135`).

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
