# Stage 2 — Grade formation

Design intent: `lat.md/crops.md#Crop quality and rotation memory` describes grade formed at harvest from moisture/test weight, with quality override bands (malting, disease, sprout, PHI).

Current source: `src/farmbench/engine/crop-completion.ts:2222-2244` stamps `lot.grade` from `phiViolated → 'sample'`, then `crackedDowngrade ?? maltingGrade ?? diseaseGrade ?? sproutGrade ?? quality.grade ?? harvestGrade(...)`. `harvestGrade` (`harvest.ts:172-190`) consumes moisture and test weight only. Realized test weight is stored on the lot at `crop-completion.ts:2229`; `readGrainLotQuality` (in `harvest.ts`) exposes it to observation. The PHI flag is persisted at `crop-completion.ts:2275`.

Live chain: harvest work order → `crop-completion.ts:2230` grade stamp → persisted `inventory[].grade` → `effectiveGradeForLot` (`drying.ts:803-831`) → `spotQuoteForLot`/`settledLotPriceCents` → cash.

Verdict: **works.** The agent can read the grade back (`observe-views.ts:656`). The "protein ignored by `harvestGrade`" nuance is tracked in audit 16; here the malting override is the protein-to-grade path. [source-verified]
