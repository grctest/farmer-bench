# Stage 5 — Tillage and rotation

Tools: `set_tillage_system` (field-work.ts:1570-1596, M/A/E), `start_work_order operation=till`, `plant_field`.

| Element | Evidence (source-verified) |
|---|---|
| Tool/schema | set_tillage_system validates isTillageSystem enum (conventional/reduced/strip_till/no_till/ridge), UNKNOWN_FIELD otherwise; writes field.tillageSystem only (no charge) |
| Policy gates | tillageSystemForbids/tillageConflictReason (tillage-policy.ts:74-103): strip_till/no_till forbid till+plow, ridge forbids plow; completion till branch refuses no-till till (lat crops.md) |
| Completion effects | applyFieldOperationCompletion till branch (crop-operations.ts:1683+): seedbedQuality from depth/passes×depth-gauge calibration, weedMultiplier clamped 0.6-1.0 applied to seedbank (:1835,1874), residueRetention by policy×condition, compactionRetention, phosphorusRetention; cover termination residueCredit weedSeedbankFactor default 0.85 (:1427-1429) |
| Night settlement | tillagePolicySettlement (tillage-policy.ts:144-168): residue decay 0.01×2(1−retention) per tick, compaction relief 0.02×(1−factor) per tick — called in Night agronomy settledTillage; erosion × policy.erosionMultiplier (agronomy.ts:1398-1405) |
| Rotation writes | applyPlantCompletion folds fitness; field history bounded 4 seasons (field-history.ts:55 lat); withFieldHistoryOncePerCropYear dedupes |
| Rotation quality | refinedRotationQualityFactor (crop-quality.ts:640-675): consecutive penalty to 0.86, root repeats ×0.96, legume +2%, pathogen ×(1−0.08p), weed ×(1−0.04×rotationWeedPressure :1715), clamp 0.72-1.05. Live in Night managementQuality (agronomy.ts:1984-1999) × zonedRotationPenaltyFactor |
| rotationAcceptance | field-history.ts:138-199: always accepted=true unless policy=strict; penaltyFactor floor 0.7 (interval ≤0.12 + consecutive ≤0.15). plantingRotationQuality (:644) feeds planting fitness |
| Persisted/invariants | tillageSystem on field; history invariants in invariants-advanced-systems |
| Observation | field status publishes tillage/rotation; grid tick also uses refinedRotationQualityFactor (grid-tick.ts:670) |
| Ledger/NAV | Till fuel/wear via scheduler completion charges; rotation via yield/grade |
| file:symbol | tillage-policy.ts#tillagePolicySettlement/#tillageSystemForbids; field-history.ts#rotationAcceptance/#plantingRotationQuality; crop-quality.ts#refinedRotationQualityFactor/#rotationWeedPressure |
| Evidence | source-verified |
| **Gate verdict** | **Pass (source)** for Exposed/Reachable/Executed/Effective/Settled; economical not probed. Note: two rotation factors (rotationAcceptance penalty at planting vs refinedRotationQualityFactor nightly) both apply — intentional layering per lat, but agent sees only net quality |
