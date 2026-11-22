# Stage 4 — Honey taint

The persona's profit edge is keeping honey untainted for sale. This stage asks whether smoke affects `honeyGrade` or honey lots, or whether taint is absent from apiary quality. It is absent: honey grade is computed from moisture, floral purity, crystallization and treatment residue, and honey harvest takes grade inputs from the caller. There is no smoke-taint channel anywhere in the apiary quality, harvest or observation paths.

## What works

- `honeyGrade` (`src/farmbench/engine/apiary-quality.ts:639-683`) is a real, bounded grader: grade A needs moisture ≤18.6 %, purity ≥90 and no crystallization; B allows ≤20 % / ≥80; C ≤22 %; residue violation forces `processing`. Multipliers are A=1, B=0.9, C=0.72, processing=0.4 (`:661-681`), and `issues` names each defect.
- Grade genuinely reaches cash. `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:24`, evening-only `:34`) mints an `HNY-*` lot, picks the worst colony grade, computes `valueCents = baseValueCents * lotGradeMultiplier` via `gradeMultiplier`, writes `honeyGrade`/`honeyMoisturePct`/`honeyFloralPurityPct` back to each colony and updates buyer standing (`:155-215,265,294`). `qualityAdjustedPriceCents` (`src/farmbench/engine/market-sale-paths.ts`, [[lat.md/enterprise-economics#Chains and sale paths]]) applies grade to sale price.
- `dryStorageSuitability` (`apiary-quality.ts:714-769`) and `buyerStanding` (`:820-879`) are live keepability and buyer-quality mechanics; `buyerChannelGate` (`:1121-1149`) suspends a seller after residue violations. `get_apiary_quality` reads the persisted grade back to the agent (`foundation.ts:381-425`). [[lat.md/enterprise-economics#Apiary quality]]
- `ApiaryState` already has the right shape for a persisted taint signal — `honeyGrade?`, `honeyMoisturePct?`, `honeyFloralPurityPct?`, `buyerStanding?`, `chainAudit?` (`src/farmbench/engine/bees.ts:90-98`) — so a new taint field would fit the existing seam.

## What is broken or missing for an AI agent

- **`honeyGrade` has no smoke input.** Its parameter object is `{moisturePct, floralPurityPct?, crystallized?, residueViolation?}` (`apiary-quality.ts:639-644`); smoke index, air quality and work-window status are not accepted. There is no `smokeTainted`/`smokeTaintPct` field on `HoneyQuality` (`:628-636`), so taint cannot be represented in the grade result, its `issues` list or its multiplier.
- **Harvest grading is caller-supplied.** `harvestApiaryHoney` takes `moisturePct = numberArg(input, 'moisturePct', 17.5)` and `floralPurityPct = numberArg(input, 'floralPurityPct', 92)` (`registry-apiary-harvest.ts:159-167`) and feeds those straight into `honeyGrade` (`:167-175,185-190`). The caller can therefore assert any moisture/purity it likes and obtain grade A; even a real environmental taint would be bypassable unless the engine derives these values. This is the only place honey lots are graded.
- **No taint exists on honey lots or apiary state.** A repo-wide search finds `smoke_damaged` only in `src/farmbench/engine/bin-entry.ts:1296,1311` (grain inventory), never on an `HNY-*` lot or an `ApiaryState`. `get_apiary_quality` reports no taint (`foundation.ts:381-425`), and `ApiaryObservation` (`observe.ts:749-764`) has none either.
- **The residue path is the wrong mechanism.** The only "contamination" branch is `chemicalResidueViolation` from Varroa treatment (`bees.ts:36`, used at `apiary-quality.ts:657,662` and `registry-apiary-harvest.ts:172,190`), which is a beekeeper action, not an environmental smoke exposure. Smoke cannot set it.
- **Docs describe a quality model with no taint lens.** [[lat.md/enterprise-economics#Apiary quality]] lists grading, extraction, forage and buyer channels as the whole apiary-quality surface; [[lat.md/livestock#Apiary]] lists siting, bloom, capacity and standing. Neither mentions smoke taint, so an agent reading the docs has no reason to expect one.

## How to fix

1. Extend `HoneyQuality` with `smokeTaintPct` (0..100) and a `smoke taint` issue string; add a smoke input to `honeyGrade` and apply a documented taint band (e.g. ≥30 taint forces grade B/C, ≥60 forces `processing`) with a multiplier consistent with `qualityAdjustedPriceCents`.
2. Accumulate exposure in the apiary tick: add `smokeTaintPct` to `ApiaryState`, derived from consecutive restricted smoke days via `smokeHoneyTaintRisk(smokeIndex, days)`; do not let harvest re-derive it from caller args.
3. Change `harvestApiaryHoney` (`registry-apiary-harvest.ts:159-215`) to read moisture/purity/taint from colony state (engine-owned), not from `numberArg`; keep caller overrides only behind an explicit, documented calibration flag. Route the tainted grade through `buyerStanding` and `buyerChannelGate` so repeated smoke taint can suspend a seller.
4. Surface `smokeTaintPct`, taint issues and the resulting price multiplier in `get_apiary_quality` (`foundation.ts:381-425`) and `ApiaryObservation` (`observe.ts:749-764`), and add a fixed-seed test that smoke-exposed honey sells for less than clean honey in the same lot.

## Evidence

Source-verified: `src/farmbench/engine/apiary-quality.ts:628-636,639-683,714-769,820-879,1121-1149`; `src/farmbench/tools/livestock/registry-apiary-harvest.ts:24,34,155-215,265,294`; `src/farmbench/tools/registry/foundation.ts:381-425`; `src/farmbench/engine/bees.ts:26-36,71-98`; `src/farmbench/engine/observe.ts:749-764`; `src/farmbench/engine/bin-entry.ts:1296,1311`. [[lat.md/enterprise-economics#Apiary quality]], [[lat.md/enterprise-economics#Chains and sale paths]], [[lat.md/livestock#Apiary]] Runtime probe unavailable (environment EIO); see folder README.
