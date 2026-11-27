# Audit: nuisance-complaint farmer (v2)

**Verdict: Ready end-to-end.** The full six-kind taxonomy is live, complaints are recorded causally and by events, standing mutates, and standing feeds both a spot-sale price multiplier and a 400-cent-per-point NAV book adjustment. Not advisory-only.

**Lens:** neighbour nuisance complaints (odour, runoff, noise, trespass, drift, crop damage) and community standing; the edge is keeping standing high. Scope excludes spray chemistry, nutrient math and herd output except where a nuisance decision changes them.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads plus a Node 26 `--experimental-strip-types` runtime probe of pure helpers (no file writes, no live provider). **`S` = source-verified, `R` = runtime-probed.** No full CLI season run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Taxonomy](stage-2-taxonomy.md)
3. [Recording](stage-3-recording.md)
4. [Standing](stage-4-standing.md)
5. [Proximity](stage-5-proximity.md)
6. [Price and terms](stage-6-price-and-terms.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/community-welfare.md` — community standing and neighbour relations.
- `lat.md/environmental-systems.md` — waste handling and nuisance sources.
- `lat.md/compliance-trade.md` — complaint consequences and market terms.
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`.

## Key source symbols

`engine/community.ts#COMMUNITY_COMPLAINT_KINDS` (`:109`), `#communityStandingMultiplier` (`:129`), `#communityTermsMultiplier` (`:137`), `#adjustNeighbourStanding` (`:461`), `#recordNeighbourComplaint` (`:516`), `#nearestSensitiveNeighbour` (`:612`), `#applyCommunityComplaintEvents` (`:1081`); `engine/wildlife.ts#wildlifeAlerts` (`:710`); `engine/scoring.ts#standingCents` (`:399-423`); `tools/registry/community.ts` sale-price use (`:842-860`).

## Bottom line

**Works:** six live complaint kinds, event and causal-night recording, bounded standing mutation, spatial neighbour selection, complaint notices with `respond_to_complaint`, a real ±5% sale-price effect and a real NAV book adjustment.

**Gaps:** the price effect is small (≤5%) and only on neighbour-gated spot sales; the NAV book adjustment is capped/neutralized for donation-originated standing; no full-season nuisance policy counterfactual.
