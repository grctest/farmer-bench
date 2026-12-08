# 55 - Biogas-revenue farmer

Audit of the herd-size and power-gated digester lens: flat annual biogas revenue with digestate returned to soil, over a 365-day season.

## Overall verdict

**Partially functional -> Partially functional** (original verdict -> enhanced verdict; not re-graded).

- **Technical result:** the build gate, settlement posting, digestate inventory and digestate application are all real and wired to tools. `build_digester` checks herd >= 100 and `powerAvailable`; `settle_biogas_revenue` posts cash and creates a digestate lot; `apply_digestate` consumes that lot and applies nitrogen/residue to a field. Digester disposal also realizes the resale share through the structure value.
- **Economic result:** the biogas cash leg is flat by design (`BIOGAS_REVENUE_IS_FLAT = true`) and independent of herd or feedstock. Herd size only scales the digestate coproduct, and because digestate is booked to inventory at a cash cost, a larger herd actually *reduces* net cash. The settle tool additionally reports `revenueCents`/`flatCashCents` as the gross flat figure, not the net cash posted.

### Enhancement pass

Re-verified from current source (no runtime probe): 4 findings confirmed, 2 corrected (F55-1 High -> Medium, F55-2 Medium -> Low), 0 invalidated, 1 new. The new High finding is that `sell_structure` can sell the digester structure while the digester keeps paying revenue and carrying its decommission liability. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Stage documents

| Stage | Document |
| --- | --- |
| 1 Orientation / 2 Build gate | [stage-01-orientation-build.md](stage-01-orientation-build.md) |
| 3 Feedstock / 4 Revenue / 5 Resale share | [stage-02-feedstock-revenue-resale.md](stage-02-feedstock-revenue-resale.md) |
| 6 Digestate / 7 Tools and price | [stage-03-digestate-tools.md](stage-03-digestate-tools.md) |
| 8 Settlement and evidence | [stage-04-evidence.md](stage-04-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

Seed 42, current ruleset, "standard diversified farm", 365 days; not re-probed.
