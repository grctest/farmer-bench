# Stage 7 — Profit

Reconcile automation capital, service, fuel, protected yield, avoided shrink, cash and NAV
across repeated outages and a no-backup control; separate uptime support from persona
economics.

## Evidence

| Claim | Evidence | Class |
|---|---|---|
| Generator fuel is priced per night | `fuelDeliveryCostCents(litres)` posted to utilities/cash (`power-system.ts:356-372`) | source-verified |
| Capital is posted to equipment | `automation-assets.ts:191-207` | source-verified |
| Residual value is condition-based | sale proceeds `capital*condition/100` (`:515-516`) | source-verified |
| Backup covers load only when sized | `powerAvailable` kw ≥ load (`:219-223`) | source-verified |
| Fuel is burned even when load is not covered | **Yes** (M-39-A) | source-verified |
| Maintenance is capitalised | **Yes** (L-39-B) | source-verified |
| 365-day fixed-seed outcome | **not re-probed** | n/a |

## Reasoning

- Backup power has real costs (capital, fuel, service) and real benefits (automation keeps
  running, storage shrink avoided, housing preserved).
- M-39-A means an under-sized generator burns fuel without protecting automation, so a naive
  agent that buys a generator smaller than its installed load pays for no uptime benefit.
- L-39-B inflates the equipment asset and hides maintenance expense, so NAV and profit are
  both overstated relative to true cash economics.
- No repeated-outage run or no-backup control was executed; profitability is neither
  asserted nor denied.

## Assessment

**Not verifiable (economics).** Uptime mechanisms are partially supported (M-39-A, L-39-B).
A fixed-seed 365-day run (seed 42 / current ruleset / standard diversified farm) would be
required and was not authorized.
