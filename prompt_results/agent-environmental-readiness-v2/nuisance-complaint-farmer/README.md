# Audit: nuisance-complaint farmer (v2, re-run against current source)

**Verdict: works end-to-end; the remaining gaps are scope and granularity of an otherwise live system.** The full six-kind taxonomy is live, complaints are recorded causally and by events, standing mutates within bounds, and standing feeds a spot-sale price multiplier plus a 400-cent-per-point NAV book adjustment. Per-neighbour standing and complaint history are now observable.

**Lens:** neighbour nuisance complaints (odour, runoff, noise, trespass, drift, crop damage) and community standing. Out of scope: spray chemistry, nutrient math, herd output, home life/succession.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads. Evidence: **[source-verified]**, **[runtime-probed]** (Node 26 `--experimental-strip-types`), **[committed-artifact]**. No live provider, no full CLI run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Taxonomy](stage-2-taxonomy.md)
3. [Recording](stage-3-recording.md)
4. [Standing](stage-4-standing.md)
5. [Proximity](stage-5-proximity.md)
6. [Price and terms](stage-6-price-and-terms.md)
7. [Profit](stage-7-profit.md)
8. [Findings and fixes](findings-and-fixes.md)

## Key design docs

- `lat.md/community-welfare.md#Community standing` — standing, bands, multipliers and complaint taxonomy.
- `lat.md/environmental-systems.md` — waste handling and nuisance sources.
- `lat.md/compliance-trade.md` — complaint consequences and market terms; `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`.

## Key source symbols (current line numbers)

`community.ts#COMMUNITY_COMPLAINT_KINDS` (109), `#communityStandingMultiplier` (129), `#communityTermsMultiplier` (137), `#adjustNeighbourStanding` (461), `#recordNeighbourComplaint` (516), `#nearestSensitiveNeighbour` (612), `#complaintChain` (~905-947), `#communityObservationBlock` (950), `#applyCommunityComplaintEvents` (1081); `wildlife.ts#wildlifeAlerts` (710); `observe-views.ts:1387-1404` (community + neighbours views); `scoring.ts` standing Cents (~399-423); `tools/registry/community.ts` sale-price use (854-860); `runner/lifecycle-drivers-environmental.ts` neighbourLens (~1022).

## Bottom line

- **Works:** six live complaint kinds, event and causal-night recording, bounded standing mutation, spatial neighbour selection, complaint notices with `respond_to_complaint`, a real spot-price effect and a real NAV book adjustment, plus per-neighbour observation.
- **Broken/missing for an agent:** the price lever is mild and only on neighbour-gated spot sales; odour/noise/trespass target the first neighbour; a fixed 7-day dedup collapses repeat nuisances.
- **Resolved since prior run:** the "no per-neighbour history in observation" finding no longer reproduces — `observe-views.ts:1394-1404` publishes a neighbours array with standing and `community.complaintChain` carries `neighbourId`.
