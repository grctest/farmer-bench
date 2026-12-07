# Stage 4: Spatial and setback interaction

**Verdict: PARTIAL.** The donation distance gate correctly uses Milltown's 2.5 km distance, but the same published constant is reused as a drift radius for other kinds, and no town-facing setback reads the town's geometry.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Donation uses town distance | PASS | `TOWN_DONATION_MAX_DISTANCE_KM = 5`, checked against `neighbour.distanceKm` (`src/farmbench/engine/community.ts:104`; `src/farmbench/tools/registry/community.ts:279-294`) | source-verified |
| Drift exposure uses town geometry | PASS | `DRIFT_KIND_MAX_DISTANCE_KM.town = 3`; `neighbourIsDriftExposed` uses `distanceKm`/bearing (`src/farmbench/engine/community.ts:652-661`, `:680-699`, `:743-781`) | source-verified |
| One meaning per distance constant | FAIL | `TOWN_DONATION_MAX_DISTANCE_KM` is also the drift radius for `food_bank` and `coop` (`src/farmbench/engine/community.ts:659-660`) | source-verified |
| Town-facing setback enforced | N/A | no setback path targets the town; spray buffer uses nearest sensitive neighbour (`src/farmbench/tools/work-order-planning.ts:506-511`) | source-verified |

## Trace

- Public tools: `donate`, `get_drift_risk`.
- Handler: `donationPreconditions` (`src/farmbench/tools/registry/community.ts:262-326`); `driftComplaintRisk` (`src/farmbench/engine/community.ts:743-781`).
- Engine mutation: donation only.
- Persisted state: neighbour distance/bearing from catalog.
- Observation: `communityReport.donationRules` publishes kinds and town max distance (`src/farmbench/engine/community.ts:534-537`).
- Ledger / NAV: none.

## Note

See NT-03 for the constant conflation.
