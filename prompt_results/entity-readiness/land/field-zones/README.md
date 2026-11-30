# Entity-readiness re-run — Field zones
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: L-04 — Harvest writes per-zone history inline but does not refresh field.zoneHistories [Medium]; L-06 — No invariant rejects out-of-order or duplicate crop-history rows [Medium]; L-05 — Three documented history helpers have no production caller [Low]; L-01 — Module-private constants are cited as public symbols [Low]

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Evidence and persona

- Seed: 1 (published regression seed; not re-probed this run); ruleset: realism_v1 (--cellM 5) with standard bit-identical control; opening: catalog opening state, yearIndex 0, day 1 (engine/clock.ts:77); horizon: 365 days / 1 season; second season considered by source traversal only.
- Evidence: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was **not re-probed**.
- No source, test, config, `lat.md/`, prompt or golden artifact was modified; only this folder was rewritten.

## Technical support

Source traversal confirms zone creation/assertion, bounded commit with rollback, per-zone soils/histories, zonal work-order slicing, zone→NAV settlement and realism_v1 observation are present with live callers, and that absent zone keys leave standard runs bit-identical. Residual history-mirror and invariant gaps are listed below.

## Economic viability

Not established for this entity. The committed whole-farm reference (`docs/reference/scripted-year-baseline.json`, CA) is not a zonal counterfactual, and no fixed-seed dispatcher probe was re-run. Technical support is not a profitability claim.

## Stage index

| Stage | Verdict |
|---|---|
| [Identity, catalog and zone creation](stage-01-identity-catalog-and-zone-creation.md) | Fully functional |
| [Zone commit and rollback](stage-02-zone-commit-and-rollback.md) | Fully functional |
| [Lease terms and renewal](stage-03-lease-terms-and-renewal.md) | Fully functional |
| [Soil state and quality](stage-04-soil-state-and-quality.md) | Fully functional |
| [Field condition and trafficability](stage-05-field-condition-and-trafficability.md) | Fully functional |
| [Crop history and rotation memory](stage-06-crop-history-and-rotation-memory.md) | Partially functional |
| [Spatial zones and per-zone truth](stage-07-spatial-zones-and-per-zone-truth.md) | Fully functional |
| [Drainage and water interaction](stage-08-drainage-and-water-interaction.md) | Fully functional |
| [Zone work-order slicing](stage-09-zone-work-order-slicing.md) | Partially functional |
| [Observation and alerts](stage-10-observation-and-alerts.md) | Fully functional |
| [Zonal settlement and NAV](stage-11-zonal-settlement-and-nav.md) | Fully functional |
| [Profit, invariants and repeatability](stage-12-profit-invariants-and-repeatability.md) | Partially functional |

## Findings (Medium 2, Low 2)

- L-04 [Medium] — Harvest writes per-zone history inline but does not refresh field.zoneHistories
- L-06 [Medium] — No invariant rejects out-of-order or duplicate crop-history rows
- L-05 [Low] — Three documented history helpers have no production caller
- L-01 [Low] — Module-private constants are cited as public symbols

Full evidence, exact fixes and regression pairs: [findings-and-fixes.md](findings-and-fixes.md).

## Now-fixed since the dated audit

- FIXED — Documented-but-dead land-rights / crop-share / lease helpers now have production callers
- FIXED — Lease notice, renewal and renegotiation chain is live, not silent
- FIXED — Field status and auction reads expose soil class and parcel features
- FIXED — Capital gain is now a bounded, state-derived revaluation
- FIXED — Financed purchase enforces an LTV-derived minimum down payment
- FIXED — Per-zone stands and zone yield roll-up now reach NAV and quality

## Verification

See [verification.md](verification.md) for method, persona record, evidence classes and the explicit no-runtime-reprobe statement.
