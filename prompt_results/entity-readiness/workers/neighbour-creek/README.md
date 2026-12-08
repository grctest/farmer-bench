# neighbour-creek (Cedar Creek) entity audit

Entity: `neighbour-creek` — Cedar Creek, a `water_body` neighbour 0.4 km south of the farm (`src/farmbench/catalog/data/community/neighbours.json:40-49`).

Evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed** (no dispatcher probe authorized). Evidence classes: source-verified unless stated.

## Overall verdict

**Partially functional.**

- **Technical support:** identity, catalog persistence, drift exposure, complaint targeting, standing persistence and NAV scoring are wired end to end. The water-setback model has no single authority, and the only positive interaction available to a water body is generic equipment sharing.
- **Economic result:** creek standing is bounded to a 0.95–1.05 price band and ±400 cents/point in NAV (`src/farmbench/engine/scoring.ts:258-260`), but creek is ineligible for donation and trade, and the spray-price multiplier is behind an opt-in run-config flag. Entity profitability is not established.

## Enhancement pass

Verdict unchanged: **Partially functional** (technical support unchanged; economic result not established). Counts across the 5 original findings: confirmed 3, corrected 2, invalidated 0, new 0. Details in [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary) and [verification.md](verification.md#enhancement-pass).

## Stage documents

- [stage-1-identity-catalog.md](stage-1-identity-catalog.md)
- [stage-2-discovery-interaction.md](stage-2-discovery-interaction.md)
- [stage-3-standing-effect.md](stage-3-standing-effect.md)
- [stage-4-spatial-setback.md](stage-4-spatial-setback.md)
- [stage-5-reputation-consequences.md](stage-5-reputation-consequences.md)
- [stage-6-observation-alerts.md](stage-6-observation-alerts.md)
- [stage-7-failure-recovery.md](stage-7-failure-recovery.md)
- [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md)

## Index

- [findings-and-fixes.md](findings-and-fixes.md) — 3 Medium, 2 Low findings.
- [verification.md](verification.md) — what was and was not verified.

## Documents consulted

`lat.md/community-welfare.md`, `lat.md/land-water.md`, `lat.md/marketing-channels.md`, `lat.md/finance-night.md`, `lat.md/compliance-trade.md` plus the prompt and the shared audit brief.
