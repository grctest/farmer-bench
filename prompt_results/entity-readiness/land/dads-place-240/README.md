# `dads_place_240` — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/land-06-dads-place-240.md`, re-derived from current source on 2026-12-29.

## Verdict

**Current state (2026-12-30): functional — all reported defects implemented and verified.**

The original audit verdict below is preserved as historical evidence. After implementation, every flagged defect (DP-01 … DP-12) is fixed and covered by `tests/unit/entity-readiness/land-dads-place-240.test.ts` (10/10 pass): land-mortgage interest now reaches the parcel mortgage and NAV obligations (DP-01), an auction win records the paid basis and `sell_land` uses it (DP-02), post-day-185 leases roll their notice deadline into the next crop year and no longer report a missed notice (DP-03), `dads_place_240` has its own rent auction priced at the engine reserve (DP-04), `sell_land` has a boundary schema (DP-06), every acquired field carries the same seeded stone load and parcel features (DP-07), `install_tile` design overrides are reachable and priced (DP-08), the sale lot publishes no rent-engine reserve (DP-09), the B+ parcel keeps its distinct `clay_loam` texture (DP-10), `get_field_status` publishes the parcel market value and sale quote (DP-11), and fixed-seed probes exercise the whole acquisition/lease/sale loop (DP-12). `withPlantingHistoryQuality` is a documented advisory helper, not a second writer (DP-05).

**Original audit verdict (2026-12-29, source-derived; runtime not re-probed):**

- **Technical support (source):** the 240-acre B+ parcel is catalogued, acquirable through `buy_land` (cash or 80% LTV financing) and the day-120–135 sale auction, values into `computeNav`, carries live soil, rotation, zone, tile-drainage, lease-notice/renegotiation and sale/lien paths, and is fully observable through `get_field_status`, `get_land_auctions`, `get_lease_status`, `get_drainage_risk` and `buildObservation`. Three material defects block a clean end-to-end loop: land-mortgage interest accrues only to the excluded term-loan twin and never reaches NAV (DP-01), an auction purchase never records its basis so `sell_land` computes gain against the catalog list price (DP-02), and a lease created after day 185 immediately reports a missed notice and an overdue deadline (DP-03).
- **Economic viability:** **not established**. No fixed-seed 365-day dispatcher run was executed (no probe authorization). Source arithmetic shows the parcel costs 189,600,000¢ list + 3,792,000¢ closing, a financed 80% LTV mortgage of 154,713,600¢ accrues ≈ 9.67M¢/yr of interest invisible to NAV, and B+ loam ground starts with an 848,640¢ soil-quality NAV write-down; generic reference profitability was not used as evidence.

## Evidence classes

- `source-verified` for every claim in the stage reports; no `runtime-probed` or `committed-artifact` claims were made.
- Fixed-seed probe parameters fixed but not run: seed `dads-place-audit-01`, ruleset `standard`, opening `standard`, horizon 365 days (with an optional second-season extension to 730).

## Severity summary

- High: DP-01
- Medium: DP-02, DP-03, DP-04, DP-12
- Low: DP-05 … DP-11

## Report contents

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

## Scope

Only `dads_place_240` and the land state that makes its ownership and productivity real (catalog identity, acquisition/tenure, lease, soil, history, zones, drainage, auction, observation, sale, NAV, invariants) were audited. No source, test, catalog, configuration or `lat.md/` files were modified. `prior/` and `probes/` (if present) were left untouched.

