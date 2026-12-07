# Stage 9 — Harvest execution and quality grading

**Stage question:** Does a real alfalfa cut need a crop-scoped forage cutter and a conditioned windrow (not a grain combine), are rain and wet baling graded, and do US No.1/No.2/sample grades persist on each lot with rollback on rejection?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Header must scope the crop | `registry-work-order-harvest.ts:459-477`; `headerCoversCrop` `machinery-configure.ts:207` | source-verified | confirmed |
| Forage cutter is crop-scoped; cover_mix in cutter scope | `forage.ts:76` comment; `FORAGE_CROPS` `forage.ts:80` | source-verified | confirmed |
| Alfalfa grade from `alfalfaForageQuality` | `crop-quality.ts:598`; consumed `crop-quality.ts:981` (`harvestQualityOverlay`), `forage.ts:1055-1071` (`hayGrade`) |
| US No.1 ≥0.85, US No.2 ≥0.7, else sample | `crop-quality.ts:611-617` | source-verified | confirmed |
| Grade persisted on lot | `forage.ts:1086-1140` (inventory row `grade: hayGrade`) | source-verified | confirmed |
| Rain damage capped into grade | `forage.ts:1065` (`rainDamagePct: min(1, rainHits*0.5)`) | source-verified | confirmed |
| Wet baling graded/rejected | `forage.ts:922`, `:952-953`, `:1025-1035` | source-verified | confirmed |
| Integer quantity | `forage.ts:984` (`Math.floor`), `harvest.ts` integer guard | source-verified | confirmed |
| Rejected bale does not mint a lot | `forage.ts:1169` notice; no inventory row written on failure | source-verified | confirmed |
| Stand regrows after cut (perennial) | `crop-completion-harvest.ts:196-219` | source-verified | confirmed |
| Expected yield 6 t/ac per cycle | `alfalfa.json` `yield_ceiling 6 t/ac`; but `FORAGE_CROPS.alfalfa.yieldKgHa = 6_000` kg/ha | source-verified | **inconsistent magnitude** |

## Full trace

`harvest_field`/`manage_forage` → work order → machine scope check → completion → `baleForage` (`forage.ts:906`) → `harvestQualityOverlay` → `alfalfaForageQuality` → grade cap (`applyBaleGradeCap`, `baleMustinessGradeCap`) → inventory lot + provenance `ForageLotRecord` → `sell_forage` → `settledLotPriceCents`.

## Source-verified specifics

- Grade is state-derived: stand age, cumulative quality, delay and rain all feed the score; the caller cannot pass a grade.
- A cut on a perennial stand resets the stand rather than destroying it.

## Gaps

- **AF-ALF-M1:** `FORAGE_CROPS.alfalfa.yieldKgHa` (6,000 kg/ha) is not reconciled with the catalog 6 t/ac ceiling (≈13,400 kg/ha). One of the two is wrong or the forage value is per-cut and undocumented.
- Two harvest paths (graded `harvest_field` vs forage bale) apply different grade authorities; a grain-combine harvest of alfalfa would use `harvestGradeForCrop` (moisture/test weight) instead of `alfalfaForageQuality`.
- No runtime probe.
