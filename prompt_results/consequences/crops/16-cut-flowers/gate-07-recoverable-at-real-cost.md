# Gate 7 — Recoverable at real cost

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public recovery actions | `hold_flowers` (re-cool a held lot), `build_structure`/`repair_structure` for `flower_cooler`, `irrigate_field`, N application, `buy_hives`/rented hives, re-seed, `settle_florist_demand`, `dispose_florist_lot` |
| Handler | `holdFlowers`, `flowerCoolingGate`, `buildFlowerCoolerStructure`, `settleFloristDemand`, `disposeFlowerLot` |
| Cost | Cooler capital 400,000¢ and 24 owner hours (`FLOWER_COOLER_BUILD_SPEC`); cooler energy 900¢/day plus 200¢/day handling (`FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY`, `..._HANDLING_...`); disposal 25¢/bunch (`FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH`); irrigation/N/seed/hive market costs |
| Bounded once-only | Cooler capacity gate accepts only remaining bunch capacity; disposal removes exactly the disposed quantity; demand settlement is once per crop/year/day |
| Residual damage | Re-cooling slows further decay but does not restore the already-lost vase life or grade; a cull lot can only be disposed or sold to the cull channel |
| Gap | Cut labour recovery is not gated: when `postFlowerCutLabour` refuses (no employed worker, no `cut_gloves` PPE, shift cap), `applyFlowerHarvestCompletion` still posts a fallback labour line and completes the cut (CF-02) |
| Exact source symbol | `holdFlowers`, `flowerCoolingGate`, `disposeFlowerLot`, `postFlowerCutLabour` |
| Evidence class | source-verified |

Recovery actions are reachable and charged. The labour precondition is the exception: its refusal does not stop the cut.
