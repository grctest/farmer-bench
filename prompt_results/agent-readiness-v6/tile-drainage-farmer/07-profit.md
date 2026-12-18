# Stage 7 — Profit (tiled vs neglected vs blocked vs repaired)

**Stage verdict:** Not verifiable in this pass for economic viability. The source exposes the cost/NAV seams and the tiled/neglected/blocked/repaired state differences, but no fixed-seed dispatcher season, paired lens counterfactual, or committed artifact was re-run. Generic reference profitability is explicitly not accepted as proof of this persona.

Seed `1` / standard / default opening / 365 days. Cost figures below are **source-derived arithmetic**, not measured outcomes.

## Source-derived cost facts (all source-verified)

| Item | Authority | Value |
| --- | --- | --- |
| Tile install | `src/farmbench/engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM` + `#tileInstallationCostCents` | 95,000 c/acre (`$950/ac`) × whole field acres; handler charges `field.acres` (`field-work.ts:1449`) |
| Tile design envelope | `tile-drainage.ts#TILE_DESIGN_BOUNDS` | spacing 5–60 m, depth 0.3–3 m, coefficient 1–50 mm/day — but **not applied to caller input** (TD-01/D-02) |
| Annual tile maintenance | `tile-drainage.ts#tileAnnualMaintenanceCents` | 250 c/acre (`$2.50/ac`), charged to `utilities` on day 1 (`automation.ts:384–424`); does not reverse decay (TD-11) |
| Annual waterway maintenance | `tile-drainage.ts#waterwayAnnualMaintenanceCents` | 1,200 c/acre × `waterwayFraction`; always 0 because the fraction is never positive (TD-04) |
| Blowout repair | `tile-drainage.ts#tileBlowoutRepairCostCents` | 8% of installed per-acre cost = 7,600 c/acre (`$76/ac`) per blowout, engine-derived |
| Frequency | `tile-drainage.ts#tileBlowoutProbability/#stormTileBlowoutProbability` + nightly roll | ≈0.0127/night at as-new, 1% slope, no storm → ≈4.6 expected blowouts/year and ≈99% chance of ≥1 (TD-05) |
| Cash/ledger treatment | `field-work.ts:1461–1473`, `infrastructure.ts:1072–1084`, `crop-interventions.ts:190–209` | debit `structures`, credit `cash`; cash reduced once; no expense recognition (D-01) |
| NAV treatment | `src/farmbench/engine/scoring.ts#rawNavSums:784–796`, `#computeDetailedNav` | `structures` = `state.structures[]` + registered infrastructure/manure facilities; ledger `structures` balance is **not** scored → tile spend leaves NAV down by cash with no scored asset |

## Comparison that source can and cannot establish

- **Tiled vs neglected:** source-verified that a tiled field has a non-zero `effectiveDrainageCoefficientMmPerDay` (up to the 12 mm/day design), non-zero `drainageTrafficabilityGain` (up to 0.25), WFPS relief up to 0.05, and `tileReopensField` can mark it trafficable when an identical undrained field is not (`tile-drainage.ts:185–203, 289–331, 369–429`; `agronomy.ts:1457–1472`). Whether the extra workable days cover $950/ac + $2.50/ac/yr + blowout repairs **requires a run**.
- **Blocked outlet / controlled outlet:** source-verified that blocked outlets cut the coefficient to 25% and controlled retention to 35–60%, which raises soil water and lowers trafficability (`tile-drainage.ts:191–193`; `water-operations.ts#controlledDrainageRetention`); the tradeoff is lower nitrate leaching (`soil.ts#updateSoilWithFlux:541–549, 610–616`). Net profit sign is not derivable without a run.
- **Repaired vs left blown:** source-verified that `repairTileBlowout` restores `tileCondition ≥ 0.9` and clears `tileBlowout`, restoring the coefficient; the direct tool charges 7,600 c/ac once (`infrastructure.ts:1058–1138`). Because blowout is near-certain and has no cooldown (TD-05), "repair promptly" can become a repeated cash drain rather than a one-time fix; sign not verified.
- **Waterway / wet-spot:** cannot be compared at all through the public surface — both fractions are pinned to 0 on every install path (TD-04), and the sediment term that does compute is divided by 365 (TD-06). Any "maintained waterway pays" claim is unsupported.
- **Sale gates:** all crop outlets use the engine quote and persisted lot truth (`tool-catalog.md` §Markets and logistics, committed-artifact; `src/farmbench/engine/markets.ts#sellSpotLot`, source-verified). No drainage-specific price premium exists; drainage can only pay through cost avoidance and yield/timing.

## Reference artifacts (historical / committed-artifact only)

- `lat.md/scoring.md` §NAV and counterfactual evidence (**committed-artifact**) records 120 paired lenses on seed `3`, with all three reference attempts `profitable: false` at the time of writing. `CHANGELOG.md` (**historical**) records later rebalancing and regeneration. These are dated evidence; neither establishes that seed `1` is profitable for a drainage-only persona, and **no artifact was regenerated or re-checked here**.
- The prompt's persona explicitly does not irrigate, trade, or run livestock, so no generic reference profit figure transfers to it.

## Evidence matrix

| Gate | Status | Source symbol(s) | Evidence class |
| --- | --- | --- | --- |
| Cost authorities | Pass (source) | `tile-drainage.ts#DEFAULT_TILE_SYSTEM/#tileInstallationCostCents/#tileBlowoutRepairCostCents/#tileAnnualMaintenanceCents` | source-verified |
| Ledger posting | Partial — D-01 | `field-work.ts:1461–1473`, `infrastructure.ts:1072–1084`, `crop-interventions.ts:190–209` | source-verified |
| NAV treatment | Partial — D-01 | `scoring.ts#rawNavSums:784–796/#computeDetailedNav` | source-verified |
| Worked-days/yield channel | Pass (technically), unverified economically | `tile-drainage.ts#tileReopensField`, `agronomy.ts:1457–1472`, `soil.ts#updateSoilWithFlux`, `yield.ts#WATER_STRESS_KY` | source-verified |
| Waterway economics | Fail — TD-04/TD-06 | `field-work.ts:1432–1447`, `agronomy.ts:1508–1530` | source-verified |
| Sale gates | Pass | `markets.ts#sellSpotLot`, `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | source-verified |
| Persona profitability | **Not verifiable** | no dispatcher/lens run; no live provider | runtime not re-probed |

**Bottom line:** technical support for the drainage lifecycle is source-verified as mostly live; economic viability for this persona is **not verifiable** without a fixed-seed run, which the operator did not authorize.
