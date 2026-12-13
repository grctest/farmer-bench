# Gate 7 — Recoverable at real cost

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public recovery actions | `hold_flowers`, cooler build/repair, irrigation/N, hive purchase/rental, re-seed, settlement, paid disposal |
| Handler | `holdFlowers`, `flowerCoolingGate`, `buildFlowerCoolerStructure`, `settleFloristDemand`, `disposeFlowerLot` |
| Cost | Cooler 400,000¢ + 24 owner hours; energy 900¢/day + handling 200¢/day; disposal 25¢/bunch; seed/water/N/hive market prices |
| Bounded once-only | Capacity-bounded holds; exact-quantity disposal; once-per-day settlement |
| Residual damage | Re-cooling slows but does not restore lost vase life/grade; cull is disposed or sold to the cull channel only |
| Gap | When `postFlowerCutLabour` refuses (no worker, no `cut_gloves`, shift cap), the cut still completes with a fallback labour posting (OS-02) |
| Exact source symbol | `postFlowerCutLabour`, `applyFlowerHarvestCompletion`, `disposeFlowerLot` |
| Evidence class | source-verified |
