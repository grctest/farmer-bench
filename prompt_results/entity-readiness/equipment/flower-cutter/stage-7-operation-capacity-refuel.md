# Stage 7 — Operation, capacity, buffers and refuel

**Entity:** `flower_cutter` · **Verdict: Functional (FC-05 boundary)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Cooler/stem capacity gates bunches | `storage-logistics.ts#storageCapacityAvailable` | source-verified | Effective | PASS |
| Full cooler blocks order with next step | capacity gate + enabling tool | source-verified | Recoverable | PASS |
| Diesel price/delivery/reserve | `machinery.ts#dieselQuoteCentsPerL:1152`, `machineFuelBurnL:1280` | source-verified | Effective | PASS |
| Cutter on-board tank | `equipment.json:751,765` null; `machinery-system.ts#fuelCapacityFor:673` | source-verified | Effective | PASS (FC-05 boundary) |

**Full trace:** work order → capacity gate → fuel burn against tractor → completion. **Gates:** all PASS. **Findings:** FC-05 (Low) documented boundary.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
