# Stage 2 — Honey grade

Honey grade is no longer caller-declared: it is derived from persisted hive health and storage conditions at harvest, stored on the lot, and read by the sale. The remaining defect is that the grade multiplier is applied twice.

## What works

- `honeyGrade` (`apiary-quality.ts:123-140`) grades on moisture, floral purity, residue and smoke taint. Production callers: `dryStorageSuitability` (`:242`), `apiaryStorageQuality` (`:319`), `honeyGradeFromHiveState` (`:608`) and `tools/registry/foundation.ts:543`. [[lat.md/enterprise-economics#Apiary quality]]
- `harvestApiaryHoney` (`registry-apiary-harvest.ts:28`) computes the worst grade across harvested entries and stored qualities (`:216-232`), writes it to the lot at `:325` and prices the lot's book value with `lotGradeMultiplier` (`:233-234`).
- At sale, `honeyQualityMultiplier` (`registry-livestock-sales.ts:149-167`) derives a multiplier from hive state and only honours a stored `entry.honeyGrade` when it is *worse* (`:158-163`) — a caller cannot upgrade grade. [[lat.md/livestock#Apiary]]

## What is broken or missing for an AI agent

- **Double application:** the sale's `productQualityMultiplier` multiplies the hive-derived multiplier (`:320`) with `gradeMultiplier(lot.grade)` (`:327,336`), while the lot was already graded/priced at harvest (`registry-apiary-harvest.ts:233,325`). A grade-C lot therefore pays roughly 0.72² × 0.72 of base (plus the buyer premium), not the published single haircut (F-05).
- `manageBeesGrade` is read-only (`registry-livestock-bees-actions.ts:1194-1204`); an agent wanting to *improve* grade must act on hive health/moisture, which is indirect.
- Grade labels (`A/B/C/processing`) map to `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`: A 0, B 0.1, C 0.28, processing 0.6) but the guide matrix in [[lat.md/community-welfare#Housing and pasture]] does not state the compounding.

## How to fix

Choose one authoritative grade multiplier — either hive-derived or lot-carried — and apply it once at sale; keep harvest book value and sale price consistent with that single multiplier.

## Evidence

- `src/farmbench/engine/apiary-quality.ts:123-140,596-612`; `tools/livestock/registry-apiary-harvest.ts:216-234,321-325`; `tools/livestock/registry-livestock-sales.ts:149-167,320-340,703`; `engine/market-sale-paths.ts:22-37`.
- Probe unavailable (F-08). [[lat.md/enterprise-economics#Chains and sale paths]]
