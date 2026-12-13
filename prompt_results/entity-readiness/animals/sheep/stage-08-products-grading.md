# Stage 8 - Products and quality grading (wool and lamb)

**Status: Partially functional (source-verified).** One wool clip per flock-year with a state-derived A/B/C grade, lamb at the catalog anchor, and processor grades from persisted herd state are live. The published 3.5 kg/head wool constant is dead, and the clip is 8 lb/head.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Lamb 180 c/lb, wool 113 c/lb, manure 2 c/kg | sale tools | `catalog/data/products/livestock.json`; `animal-enterprises.ts#WOOL_CENTS_PER_LB=113` | catalog | `get_market_report` | `sell_product` | source-verified |
| One clip per year | `shear_wool`, `husbandry_task shear` | `livestock-husbandry.ts#applyWoolClip` rejects when `woolLastShearYearIndex === year` and when the `WOOL-<year>-<herd>` lot exists; `animal-enterprises.ts#shearWool` | `woolLastShearYearIndex`, lot id | `ALREADY_SHEARED` | one lot | source-verified |
| Clip quantity | shear | `livestock-husbandry.ts#shearingYield` = `head * WOOL_LB_PER_SHEEP_SHEARING(8)` lb; `animal-enterprises.ts#WOOL_KG_PER_HEAD=3.5` has no caller | lot quantity (lb) | lot readout | value = lb x grade price | source-verified |
| Grade from persisted fleece/health, not a caller label | shear, sell | `animal-enterprises.ts#woolGradeForHerd` -> `livestock-husbandry.ts#fleeceConditionGrade` (min of health band and days-since-shear band); stamped on the lot | lot `grade` | `get_field_status` inventory | `gradeMultiplier(grade)` | source-verified |
| Unshorn/older fleece grades lower | shear | `fleeceConditionGrade`: never shorn = B, <=120 d = A, <=365 d = B, older = C | lot grade | result grade | price | source-verified |
| Lamb grade from persisted state | `send_to_processing`, `manage_processor_queue` | `livestock-processing.ts#sheepCarcassGradeForHerd` -> `#processorDeliveryAcceptance` (`carcassGrade` passed by the live caller); `registry-livestock-depth.ts` derives it | herd weight/condition/health | delivery result | per-head settlement | source-verified |
| Sale gate before shipment | processor, auction, cull | `livestock-sale-gate.ts#livestockSaleGate` called before `removeHeadAndValue` in `registry-livestock-depth.ts` and `registry-livestock.ts#liveHeadSaleGateBlock` | gate result | refusal codes | none on refusal | source-verified |
| Higher grade earns more | sale | `market-sale-paths.ts#gradeMultiplier`, `#settledLotPriceCents`; `CULL_CLASS_DISCOUNT` | n/a | quote | revenue | source-verified |

## Trace

There are two wool producers and one clip authority. `shear_wool` (registry
`crop-animal-expansion.ts`) and the `shear` care task both call
`applyWoolClip`, which mints exactly one `WOOL-<year>-<herd>` lot, consumes any
collected wool units and stamps the year. The grade is computed *before* the shear
from the standing fleece, so the lot cannot be re-graded at sale. Lamb is a
catalog product; live cull/process paths derive the sheep carcass grade from the
herd's persisted weight, condition, health, quarantine and cull class.

## Findings

- **SHP-19 (Low):** `animal-enterprises.ts#WOOL_KG_PER_HEAD` (3.5 kg) is exported but has no caller, while the live clip is `WOOL_LB_PER_SHEEP_SHEARING` = 8 lb
  (~3.63 kg). The intent document and the code disagree on both unit and value.
  Fix: delete the dead constant or make it the single authority converted to lb
  (`WOOL_LB_PER_SHEEP_SHEARING = WOOL_KG_PER_HEAD / KG_PER_LB`). Positive: the
  published clip equals the lot quantity. Negative: no other product changes.
- **SHP-20 (Low):** a never-shorn flock can never grade A on its first clip
  (`fleeceConditionGrade` returns B when `daysSinceShear === null`), even at 100 %
  health, while the intent is "grade A for a normal clip". Fix: treat a never-shorn
  healthy flock as A or disclose the first-clip B in the shear result. Positive: a
  healthy first clip grades A. Negative: a sick flock still grades B/C.
- **SHP-21 (Low):** `livestock-processing.ts#processorDeliveryAcceptance` returns
  `grade: input.carcassGrade ?? 'A'`, so a caller that omits the grade gets an A
  default, contradicting the "no A default" claim in `lat.md`. The live sheep
  caller always passes `sheepCarcassGradeForHerd`, so the effective path is safe,
  but the helper alone is caller-controlled. Fix: require `carcassGrade` (or
  default to `'C'`/reject) in the helper signature. Positive: omitting the grade
  is refused. Negative: state-derived grades unchanged.
