# Stage 08 — Products and quality grading (wool and lamb)

**Verdict: partially functional.** The annual wool gate, lamb and wool catalog prices and state-derived grades are live. Two quality defects remain: an annual fleece can practically never grade A (SHEEP-07), and the published per-head wool yield disagrees with the live clip (SHEEP-10).

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Wool catalog price is 113¢/lb and lamb 180¢/lb | source-verified | `src/farmbench/catalog/data/products/livestock.json:83-89, 211-217` |
| Published wool yield is 3.5 kg/head and price 113¢/lb | source-verified | `src/farmbench/engine/animal-enterprises.ts:31-35` |
| The live clip yields **8 lb/head** (`WOOL_LB_PER_SHEEP_SHEARING`) | source-verified | `src/farmbench/engine/livestock-husbandry.ts:1775, 1816-1826` |
| `WOOL_KG_PER_HEAD` has no consumer outside its own definition | source-verified | repository grep (only `animal-enterprises.ts:33`) |
| One clip per herd-year, guarded by `woolLastShearYearIndex` **and** a per-year lot id | source-verified | `livestock-husbandry.ts:2007-2091` |
| Fleece grade is `min(health band, fleece band)`; fleece band is A only within 120 days of a shear, B to 365 days, C after, and B when never shorn | source-verified | `livestock-husbandry.ts:1780-1784, 1928-1972` |
| Clip value = lb × price × `gradeMultiplier(grade)` | source-verified | `animal-enterprises.ts:43-49, 267-297` |
| Lamb product is produced at weaning (`weanedSaleProductId('sheep') = 'lamb'`) | source-verified | `src/farmbench/engine/livestock-growth.ts:267-284` |
| Sheep carcass grade derives from weight, condition, health, quarantine and cull class | source-verified | `src/farmbench/engine/livestock-processing.ts:392-436` |
| Processor acceptance derives from persisted welfare, weight bounds, sickness, quarantine and withdrawal | source-verified | `livestock-processing.ts:964-1026` |
| Product sale prices from the catalog base and lot grade, with no caller price | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts:205-227, 646-701, 1223-1245, 1487-1518` |
| 10 head yields an 80 lb clip; a second shear yields nothing | committed-artifact | `tests/unit/engine/enh-sheep-shear.test.ts:68-206` |
| A healthy never-shorn clip grades B and earns 113 × 0.9 | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts:131-177` |

## End-to-end trace

- **Exposed.** `shear_wool`, `husbandry_task task:shear`, `manage_livestock action:collect product:wool`, `sell_product` (wool/lamb), `send_to_processing`.
- **Reachable.** A live sheep flock; inventory for the product sale.
- **Executed.** Shear handler → `applyWoolClip` → inventory lot `WOOL-<year>-<herd>` with grade and value → product sale handler → `settledLotPriceCents` → welfare/certification multipliers → FIFO inventory removal → balanced ledger entry.
- **Effective.** Grade multiplies the clip value and the sale price; welfare multiplies the sale; the clip consumes the collectable bucket so there is no second mint.
- **Observable and recoverable.** Herd observation publishes `wool.grade`, fleece age and `clipTakenThisYear`; `ALREADY_SHEARED` is a specific refusal.
- **Settled and durable.** The lot carries origin `{ herdId, day, yearIndex }`; the annual stamp persists across the year boundary.
- **Repeatable and economical.** Next year's clip is a new lot.

## Findings

### SHEEP-07 (Medium) — an annual fleece practically never grades A

`fleeceConditionGrade` gives the fleece band A only when days since shear is ≤ 120, B up to 365 and C beyond, and gives B outright when never shorn (`livestock-husbandry.ts:1956-1964`). Combined with `min(health, fleece)`, a healthy flock shorn once a year always grades B (365 days), and a never-shorn flock grades B. Grade A is reachable only by shearing again within 120 days in the next year index. The prompt's "grade A clip" is therefore not the normal outcome; the price is 10% below the A reference.

Fix: separate the fleece-age band from the heat-relief window (e.g. A at ≤ 365 days since the last clip, B at ≤ 730, C beyond), keeping `SHEAR_RELIEF_DAYS` only for heat/strike relief.
Positive scenario: a healthy flock shorn annually grades A and earns the full 113¢/lb. Negative scenario: a sick or moisture-tainted fleece still grades C and pays less.

### SHEEP-10 (Low) — published wool yield disagrees with the live clip

`WOOL_KG_PER_HEAD` is 3.5 kg/head (`animal-enterprises.ts:33`), while the clip that actually settles is 8 lb = 3.63 kg (`livestock-husbandry.ts:1775`), and `WOOL_KG_PER_HEAD` has no consumer. The prompt's "3.5 kg/head" is a documentation value, not settlement truth.
Fix: derive the clip from one constant (e.g. `WOOL_KG_PER_HEAD / KG_PER_LB` rounded) and delete the duplicate.
Positive scenario: the published kg and the clip in lb agree. Negative scenario: no second lot is minted.

### Verified live

- **Second shear blocked:** all three entry points share `woolLastShearYearIndex` and the year-stamped lot id.
- **Grade affects cash:** B pays 0.9×, C pays 0.75× of the base.
- **Processing grades are state-derived:** the sheep outlet passes `sheepCarcassGradeForHerd` into `processorDeliveryAcceptance`; caller `grade`/`avgWeightKg` keys are echoed as ignored (`markets.ts:1726-1736`).
- **Lamb is a real product:** weaned lambs become `lamb` lots with a weaned premium, saleable at the catalog 180¢/lb with welfare and certification stages.
