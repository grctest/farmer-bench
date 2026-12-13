# Gate 6 — Observable and actionable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `get_field_status`, `get_flower_enterprise_budget`, `get_storage_status`, `get_inbox` |
| Handler | `flowerEnterpriseObservation`/`advanceFlowerEnterpriseNight` (`src/farmbench/engine/flower-enterprise.ts`), observe views (`src/farmbench/engine/observe-views.ts`), cooler alerts (`src/farmbench/engine/observe-alerts.ts`) |
| What is disclosed | Flower stand stage/GDD/cut readiness; expected cuts; per-lot expiry notices `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` keyed by lot id within `FLOWER_EXPIRY_WARNING_DAYS = 2`; settlement notices keyed by settlement key; cooler gate codes `COOLING_REQUIRED`/`COOLER_FULL`; enterprise margin, cull share and enabling tools; frost gate warning at harvest |
| Enabling tool integrity | `COOLING_REQUIRED` recommends `build_structure` or `repair_structure`; cooler-full recommends a sale; disposal recommends `dispose_florist_lot`; all named tools are registered |
| Gap | No pre-cut alert for a closing cut window or missed cut; no water/N-stress alert specific to flower grade; frost is disclosed only at harvest booking, not as a standing alert |
| Exact source symbol | `advanceFlowerEnterpriseNight`, `flowerEnterpriseObservation`, `flowerCoolingGate` |
| Evidence class | source-verified |

The cold-chain, expiry and settlement claims are observable with ids and deadlines. Cut-window deadline observability is weaker than the cold chain.
