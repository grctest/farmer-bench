# Drought well-capacity irrigation-supply farmer - environmental readiness audit

Narrow lens: **an active drought discounts well capacity and raises pumping energy, so a farm with a valid water right can still be refused irrigation.** This is supply-side availability, not the yield/pasture side.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime was **not re-probed**.

## Overall verdict

**Partially functional** (original) -> **Partially functional** (enhanced; no verdict change).

- **Technical result:** drought is a live supply constraint on capacity. `droughtSeverityForState` reads the active event's severity band (not a caller label) (`water-rights.ts:307-316`), `wellCapacityMm` discounts daily deliverable litres by `1 - 0.25*severity` (`water-rights.ts:283-298`), and `checkIrrigationFeasibility` refuses a pass above the remaining discounted capacity (`water-rights.ts:746-760`). The irrigation order passes state-derived severity into that check (`field-work-irrigation-gates.ts:70-84`). Two Medium gaps remain: drought never raises pumping energy, and the capacity refusal names no enabling tool.
- **Economic result:** a refused pass leaves soil water short, feeding the ET-deficit yield path, so drought has a real yield cost when the well is near-sized. Pumping cost, however, is flat regardless of drought, so the "raises pumping energy" half of the lens is not implemented. No fixed-seed drought-vs-normal NAV counterfactual was run.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2. Severity | [stage-2-severity.md](stage-2-severity.md) | Fully functional |
| 3. Feasibility | [stage-3-feasibility.md](stage-3-feasibility.md) | Partially functional |
| 4. Energy | [stage-4-energy.md](stage-4-energy.md) | Partially functional |
| 5. Profit | [stage-5-profit.md](stage-5-profit.md) | Partially functional |

## Findings and evidence

- [findings-and-fixes.md](findings-and-fixes.md) - 0 Critical, 0 High, 2 Medium, 1 Low.

Enhancement pass: 3 confirmed, 0 corrected, 0 invalidated, 0 new (WD-01/WD-02/WD-03 re-verified in current source). Runtime not re-probed.
- [verification.md](verification.md) - what was verified, what was not, rg queries, evidence summary.

## Design references

`lat.md/land-water.md#Water rights`, `lat.md/land-water.md#Irrigation timing`, `lat.md/weather.md#Climate regimes`, `lat.md/crops.md#Yield and harvest`.
