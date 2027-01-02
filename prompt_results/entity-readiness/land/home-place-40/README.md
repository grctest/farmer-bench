# `home_place_40` — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/land-01-home-place-40.md`, re-derived from current source on 2026-12-29.

## Verdict (post-implementation, 2027-01-01)

**Fully functional for the `home_place_40` parcel loop** (source-verified plus targeted fixed-seed regression tests; full 365-day run remains environment-limited).

- All four High findings (HP-01, HP-02, HP-03, HP-04) are implemented and verified: the buyout is parcel-local, the day-185 notice mechanic applies to the starting lease, lease termination releases the parcel for the day-250 rent auction, and re-acquired fields keep the home-yard water/hopper features.
- All Medium and Low code findings are implemented and verified (HP-05..HP-10, HP-16, HP-17); HP-11..HP-15 are closed as documentation checks (the current `lat.md` has no false claim on those points).
- HP-18 is **Blocked (environment-limited)**: a 30-day fixed-seed sleep probe was killed at 120 s and the 365-day probe at 240 s; a fixed-seed 1-day (4-tick) public-dispatcher probe passed with invariants on seed `home-place-audit-01`. Exact commands and results are in `verification.md` and `findings-and-fixes.md`.
- Golden/reference artifacts were not regenerated; the HP-01 catalog edit makes `tests/golden/canary-hashes.ts` `NOOP_GOLDEN_CATALOG_HASH` stale (documented, not regenerated).

## Original audit verdict (pre-implementation, kept as evidence)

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
