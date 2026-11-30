# Findings and fixes — layer hens and eggs

Severity model: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass, or material valuation failure; Medium = partial mechanic or hidden state; Low = localized schema/document/helper drift.

## LAYER-C-01 — Medium

**Finding.** No layer coop/brooder fire or feed/water/manure spill consequence exists. `depopulationPlan`/`orderStandstill` are disease-only; litter decay in `advanceSpeciesChoresNight` is not a spill; no incident seam writes structural damage, smoke/contamination grade, or cleanup cost for the layer enterprise. Source-verified absence (prompt requires explicit record).

**Symbols.** `src/farmbench/engine/livestock-reportable.ts#depopulationPlan; src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`

**Fix.** Add a persisted poultry incident seam with structural damage, egg-lot contamination grade, ledger-posted cleanup/repair, and an observation with enabling tool.

**Positive regression.** Fire incident removes coop capacity, downgrades exposed lots, posts bounded cleanup once.

**Negative regression.** No phantom spill inferred from litter decay; repeated incident calls cannot double-charge.

## LAYER-C-02 — Low

**Finding.** Tool and lat descriptions contradict the collection handler. `speciesHusbandryToolEntries` still describes `collect_eggs` as 'counting only, no saleable lot' and `lat.md/livestock-systems.md` still claims 'never mints units', but `performSpeciesChore` books a graded, origin-stamped `EGG-CHORE-*` lot that decrements units. Source-verified plus committed-artifact.

**Symbols.** `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries; lat.md/livestock-systems.md#Species-specific husbandry`

**Fix.** Update the tool description and lat text to state that collection books a graded, origin-stamped lot consuming accrued units.

**Positive regression.** Schema description states graded origin-stamped collection consuming units.

**Negative regression.** No snapshot advertises 'no saleable lot' while the lot-creating handler is registered.

## Resolved since prior audit

- **L-1 (Critical, chore collection mints)** — RESOLVED: `performSpeciesChore` now settles `eggChoreGrade`, decrements units by lot quantity, stamps `origin` herd/day/year plus `storageQuality`, and refuses empty/duplicate claims (`src/farmbench/engine/species-husbandry.ts#performSpeciesChore`).
- **L-2 (High, no grade decay/cold chain)** — RESOLVED: nightly sweep steps warm/long-stored lots down (never up) with day-unique `EGG_COLD_CHAIN`/`EGG_STALE` notices; replay-safe (`src/farmbench/engine/species-husbandry.ts cold-chain sweep (`EGG_SAFE_STORAGE_TEMP_C`)`).
- **L-3 (High, shell discount lost after flock exit)** — RESOLVED: `eggShellQualityMultiplier` now takes min(flock, settled-lot) via `eggLotShellMultiplier` with 0.25 floor instead of defaulting to 1 (`src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`).
- **L-4 (Medium, fire/spill gap)** — STILL OPEN: disease-only incident path confirmed again this wave (`see LAYER-C-01`).
- **L-5 (Low, description drift)** — STILL OPEN: tool text and lat text still contradict the handler; fix is doc-only now that L-1 landed (`see LAYER-C-02`).

Resolved: 3; still open: 2.

## Verified as current (not findings)

- `HERD_HOUSING_CAPS.layer = 1500`; cap not raisable by tool args — `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`.
- `depopulationPlan` requires active standstill + reason; pays 0.5 indemnity — `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`.
- One refusal vocabulary with enabling tool; caller clear flags inert — `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`.
- `postLedgerEntry` validates balance, honours `onceKey`, rejects closed periods — `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Natural HPAI draw gated to `realism_v1` operator path; `standard` catastrophes are operator-ordered (comparability caveat, not defect) — `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`.
- `survivorsAfterDays` advisory-only — `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays`.
