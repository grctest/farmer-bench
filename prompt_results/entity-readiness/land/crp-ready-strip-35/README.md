# Entity-readiness re-run — CRP-ready strip 35
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: L-01 — Module-private constants are cited as public symbols [Low]; L-02 — Land-rights quotes are advisory read values, not settlement [Medium]; L-03 — Parcel-attributable profit is not established [Low]; L-04 — Harvest writes per-zone history inline but does not refresh field.zoneHistories [Medium]; L-05 — Three documented history helpers have no production caller [Low]; L-06 — No invariant rejects out-of-order or duplicate crop-history rows [Medium]; +2 more

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Evidence and persona

- Seed: 1 (published regression seed; not re-probed this run); ruleset: standard (default whole-field); opening: catalog opening state, yearIndex 0, day 1 (engine/clock.ts:77); horizon: 365 days / 1 season; second season considered by source traversal only.
- Evidence: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was **not re-probed**.
- No source, test, config, `lat.md/`, prompt or golden artifact was modified; only this folder was rewritten.

## Technical support

Source traversal confirms the parcel's catalog identity and features, acquisition/tenure, lease timing and renewal, soil and trafficability, rotation memory, zones, drainage, auction, observation, sale/lien and invariant coverage are present with live callers. Residual gaps are listed below.

## Economic viability

Not established for this entity. The committed whole-farm reference (`docs/reference/scripted-year-baseline.json`, CA) is not a parcel-level counterfactual, and no fixed-seed dispatcher probe was re-run. Technical support is not a profitability claim.

## Stage index

| Stage | Verdict |
|---|---|
| [Identity, catalog and discovery](stage-01-identity-catalog-discovery.md) | Fully functional |
| [Acquisition and tenure](stage-02-acquisition-and-tenure.md) | Fully functional |
| [Lease terms and renewal](stage-03-lease-terms-and-renewal.md) | Fully functional |
| [Soil state and quality](stage-04-soil-state-and-quality.md) | Fully functional |
| [Field condition and trafficability](stage-05-field-condition-and-trafficability.md) | Fully functional |
| [Crop history and rotation memory](stage-06-crop-history-and-rotation-memory.md) | Partially functional |
| [Spatial zones and per-zone truth](stage-07-spatial-zones-and-per-zone-truth.md) | Fully functional |
| [Drainage and water interaction](stage-08-drainage-and-water-interaction.md) | Fully functional |
| [Auction and neighbour competition](stage-09-auction-and-neighbour-competition.md) | Fully functional |
| [Observation and alerts](stage-10-observation-and-alerts.md) | Fully functional |
| [Sale, capital gain and lien](stage-11-sale-capital-gain-and-lien.md) | Fully functional |
| [Profit, invariants and repeatability](stage-12-profit-invariants-and-repeatability.md) | Partially functional |

## Findings (Medium 3, Low 5)

- L-01 [Low] — Module-private constants are cited as public symbols
- L-02 [Medium] — Land-rights quotes are advisory read values, not settlement
- L-03 [Low] — Parcel-attributable profit is not established
- L-04 [Medium] — Harvest writes per-zone history inline but does not refresh field.zoneHistories
- L-05 [Low] — Three documented history helpers have no production caller
- L-06 [Medium] — No invariant rejects out-of-order or duplicate crop-history rows
- L-07 [Low] — Catalog acquisition basis is narrower than the prompt premise
- CRP-01 [Low] — CRP enrollment effects are read-only response data, not a cash settlement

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
