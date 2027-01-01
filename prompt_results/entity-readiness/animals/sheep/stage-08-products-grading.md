# Stage 08 — Products and quality grading: wool and lamb

Evidence class: `source-verified` (2026-12-28). Verdict: **Fully functional (source)** with a low unit-drift finding (SH-05).

## What is expected

Products: lamb at 180¢/lb, wool at 113¢/lb, manure. Wool is one clip/year tracked by `woolLastShearYearIndex`; the prompt says `WOOL_KG_PER_HEAD 3.5` and grade A. A second shear in the same year must be blocked or yield nothing; the clip quantity and grade must come from persisted fleece/health state, not a caller label. `processorDeliveryAcceptance` assigns grades from persisted truth; `livestockSaleGate` gates shipments; higher grade earns more.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `shear_wool` tool; `husbandry_task action:shear`; `sell_product` (wool/lamb lots); `cull_livestock` / processing for lamb | `crop-animal-expansion.ts:472`; `animal-care.ts:660`; `markets.ts:1372` | source-verified |
| Reachable | `shearWool` rejects `!sheep` (`WRONG_SPECIES`), `head<=0` (`EMPTY_HERD`), prior-year clip (`ALREADY_SHEARED`) | `animal-enterprises.ts:344–372` | source-verified |
| Executed | `applyWoolClip` guards both `woolLastShearYearIndex === yearIndex` and an existing `WOOL-<year>-<herdId>` lot, so a second/replayed shear mints nothing | `livestock-husbandry.ts#applyWoolClip` ~2060–2150 | source-verified |
| Executed | Clip weight = `head × WOOL_LB_PER_SHEEP_SHEARING (8 lb)` via `shearingYield`; consumed from collectable `productUnitsByProductId.wool` | `livestock-husbandry.ts:1879,2095` | source-verified |
| Executed | Clip grade `woolGradeForHerd` = `fleeceConditionGrade(health, daysSinceShear)`, downgraded by `incidentGradeWriteDownShare`; grade → `gradeMultiplier` → lot `valueCents` | `animal-enterprises.ts:48`; `livestock-husbandry.ts:2010` | source-verified |
| Executed | Lamb grade `sheepCarcassGradeForHerd` from persisted `avgWeightKg`, condition (or health-derived), `healthPct`, quarantine, `cullClassForHerd` | `livestock-processing.ts:471` | source-verified |
| Executed | `processorDeliveryAcceptance` refuses clinical sickness, quarantine, withdrawal, welfare < `WELFARE_MINIMUM_STANDARD`, under/overweight, past slot, over-capacity; prices welfare/weight | `livestock-processing.ts:1006` | source-verified |
| Effective | `sell_product` prices from persisted lot grade (`worstGrade` over lots) and catalog base price; caller `grade`/price keys are ignored | `registry-livestock-sales.ts` ~740–785 | source-verified |
| Effective | Higher grade earns more (`gradeMultiplier`); wool price = 113 ¢/lb catalog, lamb = 180 ¢/lb catalog | `catalog/data/products/livestock.json`; `market-sale-paths.ts#gradeMultiplier` | source-verified |
| Effective | Unshorn/stale fleece grades B (days 121–365) or C (>365); health <85 caps at B, <70 at C | `livestock-husbandry.ts#fleeceConditionGrade` | source-verified |
| Observable | `get_herd_status` publishes sheep `wool { grade, daysSinceShear, clipTakenThisYear, clipLb, priceCentsPerLb, clipValueCents }` | `observe-alerts.ts:5291` | source-verified |
| Settled | Wool lot minted into inventory with `valueCents`; `sell_product` posts cash + gross margin once; `scoreFarmRun` values lots | `applyWoolClip`; `sellLivestockProduct` | source-verified |
| Durable | `woolLastShearYearIndex` persists across the year boundary; a new year resets the shear gate | `applyWoolClip` | source-verified |
| Repeatable | Year 2 shear allowed and mints a new `WOOL-<year2>-<herd>` lot | `applyWoolClip` | source-verified |

## Quantity check

- Live clip quantity per head = **8 lb** (`WOOL_LB_PER_SHEEP_SHEARING = 8`), i.e. 3.63 kg/head.
- Exported `WOOL_KG_PER_HEAD = 3.5` (animal-enterprises.ts) ≈ 7.72 lb and has **no caller** outside its module → SH-05.
- The prompt's "WOOL_KG_PER_HEAD 3.5" is therefore not the live clip authority; the engine returns 8 lb/head.

## Grading from persisted truth

- **Wool grade:** function of persisted health and days since the recorded shear (plus incident write-down). A caller label cannot raise the grade; the sale path reads the stamped lot grade.
- **Lamb grade:** `sheepCarcassGradeForHerd` reads persisted herd weight/condition/health/quarantine/cull class at processing; the minted lot carries `processingQuality` + `grade`. `processorDeliveryAcceptance` gates the delivery; `livestockSaleGate` gates the live-load sale.

## Findings

- **SH-05 (Low):** dead `WOOL_KG_PER_HEAD=3.5` constant vs live 8 lb/head clip.

## Post-remediation status (2026-12-30)

SH-05 is resolved in the current tree and covered by a new regression test: `WOOL_KG_PER_HEAD` derives from `WOOL_LB_PER_SHEEP_SHEARING * KG_PER_LB` (8 lb ≈ 3.63 kg per head), so the published kg constant and the live clip share one authority. Verdict for this stage: **Fully functional (technical support)**.

## Required verification

A fixed-seed probe should show: (a) `shear_wool` mints exactly one `WOOL-<year>-<herd>` lot of `8 × head` lb at grade A (healthy, within 120 days); (b) a second `shear_wool` same year returns `ALREADY_SHEARED`; (c) an immediate re-shear after recording a shear returns `ALREADY_SHEARED`; (d) a healthy lamb lot outearns a thin/low-health lot at `sell_product`.
