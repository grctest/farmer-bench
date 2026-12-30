# `home_place_40` — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/land-01-home-place-40.md`, re-derived from current source on 2026-12-29.

## Verdict

**Partially functional** — source-derived; runtime not re-probed.

- **Technical support (source):** the parcel is catalogued, leased, valued, drainable, history-bearing and sellable, and the main land/lease/soil/zone/drainage loops are wired. Four High defects block a clean end-to-end loop: an unrelated-parcel buyout quote (HP-01), a starting lease that bypasses the day-185 notice mechanic (HP-02), lease termination that leaves the parcel held and blocks the home-place rent auction (HP-03), and re-acquired fields that lose the home-yard water features (HP-04).
- **Economic viability:** **not established**. No fixed-seed 365-day dispatcher run was executed, per the no-probe rule. Source arithmetic shows the buyout mispricing and the opening-rent/catalog discrepancy (HP-01, HP-06); generic reference profitability was not used as evidence.

## Evidence classes

- `source-verified` for all claims in the stage reports; no `runtime-probed` claims.
- Fixed-seed probe parameters were planned but not run: seed `home-place-audit-01`, ruleset `standard`, opening `standard`, horizon 365 days (optional second-season check to 730).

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

## Severity summary

- High: HP-01, HP-02, HP-03, HP-04
- Medium: HP-05, HP-06, HP-07, HP-08, HP-18
- Low: HP-09 .. HP-17

## Scope

Only `home_place_40` and the land state that makes its ownership/productivity real (soil, history, zones, drainage, lease, auction, sale) were audited; no source, test, catalog, config or `lat.md/` files were modified.
