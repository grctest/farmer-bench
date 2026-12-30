# CRP-ready strip 35 — FarmBench entity readiness audit

Static audit of the single parcel `crp_ready_strip_35` for `prompts/plan-prompt/land-05-crp-ready-strip-35.md`, re-derived from current source on 2026-12-29.

## Verdict

**Partially functional.**

- **Technical support: partial.** The parcel, direct purchase/sale, soil, rotation, zones, tile drainage, auctions, CRP enrollment and Night rental all have live source paths. The program loop is not yet trustworthy: CRP pays on the wrong day, breach enforcement can be evaded, displayed enrollment effects are not persisted, and late lease creation avoids cash rent.
- **Economic viability: not established.** No fixed-seed dispatcher probe was authorized or run. Source-derived arithmetic shows the CRP rental is positive relative to the catalog reserve, but that arithmetic is not a runtime result and it is distorted by CRP-02/CRP-03/CRP-04.

## Audit frame

- Seed: `"1"` (fixed for proposed regression scenarios; not executed in this pass).
- Ruleset: `realism_v1` (the single realism mode; zones and 1 m grid defaults).
- Opening scenario: canonical `buildStartingState` farm, `standard` difficulty, day 1, year 0.
- Horizon: 365 crop days / 1,460 phase ticks.
- Runtime probes: **not performed**; all findings and pass/fail statements below are `source-verified`, with source-derived arithmetic marked as such. Committed artifacts were used only as leads, not as proof of current behaviour.

## Stage verdicts

| Stage | Verdict | Main evidence |
|---|---|---|
| 1. Identity, catalog and discovery | Partial | Parcel, soil class, price, auction and features resolve; conservation use is absent from field status and eligible-unenrolled opportunities. |
| 2. Acquisition and tenure | Partial | Direct buy/sell, closing costs, mortgage floor and NAV are live; auction purchase omits purchase-basis recording and acquired fields omit `parcelFeatures`. |
| 3. Lease terms and renewal | Partial | Notice, installments, renewal, renegotiation and expiry are live; late-created leases skip rent. |
| 4. Soil state and quality | Functional (source) | Soil creation, flux, pH/nutrient limiters and NAV soil-quality adjustment are live. |
| 5. Field condition and trafficability | Functional with observation gap | Trafficability, water stress, erosion, runoff and frost/hail gates are live; field status omits resolved runoff/microclimate values. |
| 6. Crop history and rotation | Partial | Four-season history, rotation penalty and legume nitrogen credit work; zoned fields lose the 1.02 quality credit. |
| 7. Spatial zones | Functional with caveat | Zone bounds, builders, rollups, zone NAV and briefing alerts are live; zone-history/rotation quality has the stage-6 caveat. |
| 8. Drainage and water interaction | Functional (source) | Tile install, drainage flux, trafficability gain, blowout, repair and Night effects are live. |
| 9. Auction and neighbour competition | Partial | Deterministic neighbour bids and reserve gates are live; held-lot display and auction cost basis are incomplete. |
| 10. Observation and alerts | Partial | Lease notices, zone alerts and program hints exist; CRP eligible conservation use and enrollment opportunity are under-disclosed. |
| 11. Sale, capital gain and lien | Partial | Lien guard, net cash and parcel removal are live; auction-purchased cost basis is incorrectly catalog-derived. |
| 12. Profit, invariants and repeatability | Partial / not runtime-probed | State seams persist and the invariant hub covers most domains; mortgage/feature reconciliation is absent and no 365-day probe was run. |

## Findings summary

| ID | Severity | Stage | Finding |
|---|---|---|---|
| CRP-01 | High | 2, 3, 10 | `crpEnrollmentEffects` is response-only; eligible acres, insurance acres and rent obligations are not enforced in state. |
| CRP-02 | High | 3, 10, 12 | CRP rental is paid on legacy day 200, not the advertised calibrated day 275. |
| CRP-03 | High | 3, 12 | CRP breach checks only a live crop stand at payment time and ignores persisted `crp_planting` violations/history. |
| CRP-04 | High | 2, 3, 12 | A lease created after day 1 or 215 skips one or both cash-rent installments. |
| CRP-05 | Medium | 2, 3 | Any timely acreage report unlocks CRP, regardless of parcel or cover acreage. |
| CRP-06 | Medium | 1, 10 | `get_field_status` and observations omit CRP conservation use and the next enrollment tool/deadline. |
| CRP-07 | Medium | 2, 9, 11 | Auction purchases do not record the actual purchase basis; `sell_land` recomputes from catalog price. |
| CRP-08 | Medium | 6, 7 | Zoned fields drop the legume predecessor +2% quality credit. |
| CRP-09 | Low | 1, 2, 12 | Acquired fields do not persist `parcelFeatures`; only catalog fallback reads expose the flag. |
| L-06 | Low | 12 | Invariant hub does not reconcile parcel mortgage balance to the term loan or assert persisted parcel features. |
| CRP-10 | Low | 9 | `get_land_auctions` continues to advertise an already-held parcel's lot as open. |
| CRP-11 | Low | 10 | `enroll_crp` description claims an immediate rental payment; `get_programs` names itself as the CRP rental deadline tool. |
| CRP-12 | Low | 5 | `get_field_status` omits resolved P/K runoff and microclimate values, though dedicated reads publish them. |

Prior caveats: L-02 advisory-only land-rights/lease quote helpers remain advisory and match the docs; L-04 (zone-history mirror lag) is resolved by the completion-time `mirrorHarvestZoneHistories` write; L-06 remains open above.

## Contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md)
- [stage-2-acquisition-and-tenure.md](stage-2-acquisition-and-tenure.md)
- [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md)
- [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md)
- [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md)
- [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md)
- [stage-7-spatial-zones.md](stage-7-spatial-zones.md)
- [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md)
- [stage-9-auction-and-neighbours.md](stage-9-auction-and-neighbours.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-sale-capital-gain-lien.md](stage-11-sale-capital-gain-lien.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Method

- Followed `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → normalization/validation → handler → engine mutation → Night/tick caller → observation → ledger/NAV → invariants.
- Confirmed single registrations for the audited tools and phase gates (`*` for reads, `M/A/E` for mutations).
- No source, test, catalog, configuration or `lat.md/` files were changed. `prior/` and `probes/` were not present and were not touched.
