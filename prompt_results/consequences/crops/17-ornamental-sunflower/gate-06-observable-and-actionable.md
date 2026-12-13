# Gate 6 — Observable and actionable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `get_field_status`, `get_flower_enterprise_budget`, `get_storage_status`, `get_inbox` |
| Handler | `flowerEnterpriseObservation`, `advanceFlowerEnterpriseNight` (`src/farmbench/engine/flower-enterprise.ts`), observe views, cooler alerts |
| What is disclosed | Stand stage/GDD and cut readiness; `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` per lot within 2 days of expiry; settlement notices; `COOLING_REQUIRED`/`COOLER_FULL` with enabling tools; enterprise margin and cull share; harvest frost gate |
| Enabling tool integrity | `build_structure`, `repair_structure`, `hold_flowers`, `dispose_florist_lot`, `sell_direct` are all registered tools |
| Gap | No alert before a cut window closes; no standing frost or water/N-stress alert (frost is only checked at harvest booking) |
| Exact source symbol | `advanceFlowerEnterpriseNight`, `flowerEnterpriseObservation` |
| Evidence class | source-verified |
