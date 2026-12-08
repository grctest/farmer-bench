# Domestic well (`domestic_well`) — FarmBench entity audit

Entity: the `domestic_well` water source (well, 150 LPM, 25 ML/yr, 92% reliability, 1.8 kWh/ML at 12¢/kWh) and the `WELL-<fieldId>` right/capacity it draws.

## Overall verdict

**Partially functional.** (Original verdict -> enhanced verdict: **Partially functional -> Partially functional**.)

- **Technical support: Partially functional.** The catalog row, acquisition, capacity/drought math, feasibility gates, volume/energy/stage-weight settlement, burst/winterisation hazards, drainage interaction and Night posting are implemented and wired. Three material gaps remain: a free legacy default right/well on `irrigation_pivot`/`home_yard` parcels that bypasses acquisition, a same-year allocation reset on re-purchase, and a status-vs-settlement energy-cost mismatch.
- **Economic result: Not verifiable (source-only).** Deterministic cash costs are computable (see below); the yield gain that would make the well profitable cannot be established without a runtime probe (not authorized here).

Fixed evidence setup for any statement: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Deterministic economics (source-verified constants, 40-acre field, 1 year)

- Right purchase: `25×2,500 + 150×100 + 40×1,000 = 117,500¢` = $1,175 (`src/farmbench/tools/registry/water.ts:296`).
- Settled pumping energy for the full 25 ML: `25 × (1.8/0.65) × 12 ≈ 831¢` = $8.31 (`src/farmbench/engine/water-rights.ts:785`, `:800`).
- Winterisation: `6,000¢` = $60 (`src/farmbench/engine/water-rights.ts:938`); optional frost-protection night: `18,000¢` (`:1290`); skipped-winterisation burst repair: `65,000¢` (`:941`).
- Right residual value booked to NAV: `40 × 1,000¢` = $400 once (`src/farmbench/engine/scoring.ts:243`).

The purchase cost dominates energy; profitability hinges on yield gained, which is not established from source.

## Deliverables

- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-right-acquisition-cost.md](stage-02-right-acquisition-cost.md)
- [stage-03-feasibility-gates.md](stage-03-feasibility-gates.md)
- [stage-04-source-selection-drought.md](stage-04-source-selection-drought.md)
- [stage-05-volume-energy-stage-weights.md](stage-05-volume-energy-stage-weights.md)
- [stage-06-yield-effect-uniformity.md](stage-06-yield-effect-uniformity.md)
- [stage-07-frost-winterisation-burst.md](stage-07-frost-winterisation-burst.md)
- [stage-08-setbacks-environmental.md](stage-08-setbacks-environmental.md)
- [stage-09-drainage-interaction.md](stage-09-drainage-interaction.md)
- [stage-10-observation-alerts.md](stage-10-observation-alerts.md)
- [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

High 2 · Medium 3 · Low 4 (see findings-and-fixes.md).

## Enhancement pass

All 9 findings re-derived at their cited symbols: 9 confirmed, 0 corrected in substance
(DW-02's "mint" wording and DW-05's caller-override detail were clarified), 0 invalidated,
0 new. Counts: confirmed/corrected/invalidated/new = 9/0/0/0. Runtime not re-probed.
The right residual above is pre-haircut: scored NAV applies `waterRights: 0.7`
(`scoring.ts:812`), so 400¢ books as 280¢.
