# River surface right (`river_surface_right`) — FarmBench entity audit

Entity: the `river_surface_right` water source (surface, 420 LPM, 80 ML/yr, 75% reliability, 0.9 kWh/ML at 11¢/kWh) and the `WR-<fieldId>` right/acreage gate it draws.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Identity, acquisition, acreage/volume gates, energy tariff, frost/winterisation/burst, drainage and posting are implemented. The material defect is that the surface drought cutoff used by selection and status is **not** the cut used at settlement, so a surface right keeps pumping during a severe drought that should shut it off.
- **Economic result: Not verifiable (source-only).** Deterministic costs are computable; yield response and one-seed profitability are not established without a runtime probe (not authorized).

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Deterministic economics (source-verified constants, 40-acre field, 1 year)

- Right purchase: `80×2,500 + 420×100 + 40×1,000 = 282,000¢` = $2,820 (`src/farmbench/tools/registry/water.ts:296`).
- Settled pumping energy for 80 ML: `80 × (0.9/0.65) × 11 ≈ 1,218¢` = $12.18 (`src/farmbench/engine/water-rights.ts:785`, `:800`).
- Winterisation 6,000¢; frost night 18,000¢; burst 65,000¢ (`src/farmbench/engine/water-rights.ts:938`, `:1290`, `:941`).

The purchase dominates; under drought the surface right's *advertised* availability can be zero while settlement still delivers.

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

High 3 · Medium 4 · Low 4.

## Enhancement pass

- Verdict: `Partially functional -> Partially functional` (unchanged).
- Counts: 11 confirmed / 0 corrected / 0 invalidated / 0 new. Every finding, including RS-05 (`selectWaterSource` ignores drought-deliverable annual volume), reproduces in current source.
- Runtime not re-probed. Details in [verification.md](verification.md).
