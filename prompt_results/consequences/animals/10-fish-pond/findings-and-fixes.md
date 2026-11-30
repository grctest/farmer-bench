# Findings and fixes — fish pond

Severity follows the shared contract. Evidence class is source-verified for every finding; none was runtime-probed.

## FP-01 — Medium — no pond-fire state or tool consequence

- **Severity:** Medium
- **Finding:** No pond-fire incident, writer, or tool exists anywhere in `src/farmbench/`. `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` settles water, oxygen, disease, mortality, and structure wear, but fire cannot reach `src/farmbench/engine/animal-enterprises.ts#FishPondState`, `structures[]`, workers, or liability on the audited chain.
- **Fix:** Add a bounded pond-fire incident mutating the pond and its `structures[]` entry, posting bounded cleanup/liability via `src/farmbench/engine/ledger.ts#postLedgerEntry`, and publishing an `enablingTool` in `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`.
- **Positive regression:** Contain a pond fire: assert contamination-free shutdown, one cleanup posting, condition falls within clamp.
- **Negative regression:** Uncontained pond fire: assert condition, health, and survival fall, refusal or downgrade follows persisted truth, no caller relabel clears it.

## FP-02 — Medium — spill containment quote has no persisted contamination path

- **Severity:** Medium
- **Finding:** `src/farmbench/engine/species-husbandry.ts#fishSpillContainmentQuote` computes a containment quote but has no tool caller and no writer: no feed/chemical mass persists on `src/farmbench/engine/animal-enterprises.ts#FishPondState`, and `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` never reads a contamination field. The quote is helper-only, not an implemented spill consequence.
- **Fix:** Add bounded `feedOnSiteLb`/`contaminationPct` fields to `src/farmbench/engine/animal-enterprises.ts#FishPondState`, a paid containment action charging cleanup once, and a cured water-quality effect in `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`; keep `src/farmbench/engine/animal-enterprises.ts#POND_RESIDUE_LB_PER_FISH` as the distinct post-harvest nutrient seam.
- **Positive regression:** Contain a spill: assert contamination drops, one cleanup posting, water/health adjust once.
- **Negative regression:** Uncontained feed spill: assert contamination persists into the lot, sale refusal or discount follows persisted truth, no caller relabel clears it.

## Resolved since prior audit

- **F-01 (was High) — resolved:** Dissolved oxygen and aeration now exist. `src/farmbench/engine/animal-enterprises.ts#pondOxygenPct` derives 0-100 oxygen from heat, rain, and density with clamps; `src/farmbench/engine/animal-enterprises.ts#POND_OXYGEN_ALERT_PCT` (60) gates the alert; `src/farmbench/engine/animal-enterprises.ts#aerateFishPond` restores +30 oxygen once per pond-day at `POND_AERATE_COST_CENTS`, with `ALREADY_AERATED`, worker, and stocking guards.
- **F-02 (was High) — resolved:** Fish disease and treatment now exist. `src/farmbench/engine/animal-enterprises.ts#pondDiseasePressure` combines per-pond illness with shared-water exposure above `src/farmbench/engine/animal-enterprises.ts#POND_DISEASE_ALERT_PCT` (50); `src/farmbench/engine/animal-enterprises.ts#treatFishPond` cuts pressure by 50 and adds +5 health once per pond-day at the published treatment cost, with `ALREADY_TREATED` idempotency.
- **F-03 (was High) — resolved:** Pond structure failure and repair now exist. `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` wears the matching `structures[]` entry (bounded, at most 10 points per Night); `src/farmbench/engine/animal-enterprises.ts#repairFishPond` restores condition at `POND_REPAIR_CENTS_PER_POINT` with `NOTHING_TO_REPAIR` and funds guards, and `src/farmbench/engine/scoring.ts#pondStructureConditionCents` prices the write-down.
- **F-04 (was High) — resolved as designed:** No dedicated fish buyer lane was added, and none is needed. `src/farmbench/engine/animal-enterprises.ts#sellFish` is documented as the sole lawful outlet with grade and dead-stock gates; the honey `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` was correctly not transferred to fish.
- **F-05 (was Medium) — resolved:** Pond notices now carry enabling tools. All actionable `POND_*` codes map in `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` to `manage_fish_pond`/`harvest_fish_pond`/`aerate_fish_pond`/`treat_fish_pond`, and sale-side pond alerts map through `salesAlertEnablingTool`.
- **F-06 (was Medium) — resolved:** Care double-charge fixed. `src/farmbench/engine/animal-enterprises.ts#careForFishPond` stamps `lastCareYearIndex`/`lastCareDay` and refuses same-day repeats with `ALREADY_CARED`.
- **F-07 (was Medium) — resolved:** Lien guard no longer trusts caller lots. `src/farmbench/engine/lender.ts#fishLienSaleGuard` derives collateral from the `fish` lots actually sold and ignores caller-supplied `lotId`, with the registry dispatcher passing real lots.
- **F-10 (was Low) — resolved or moot:** Consequence paths work through `src/farmbench/tools/registry.ts#TOOL_REGISTRY` regardless of public-barrel or manifest coverage; no fish consequence traced here depends on a barrel re-export.

## Verified as current (not findings)

- `fish` is not an `ANIMAL_ID`: `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` and `#ClosedAnimalIdSchema` reject it; pond ids (`POND-<yearIndex>-<n>`) and `FISH-<pond>-<year>-<day>` lots come from persisted state.
- `src/farmbench/engine/animal-enterprises.ts#FISH_GRADE_MULTIPLIER` (A/B/C) distinct from `src/farmbench/engine/market-sale-paths.ts#GRADE_MULTIPLIERS`; `src/farmbench/engine/animal-enterprises.ts#fishGrade` and `#fishProvisionalPrice` settle every lot.
- Season, cap, integer, work-order, and funds gates live: `POND_SEASON_START_DAY`/`END_DAY`, `MAX_FISH_PONDS`, `MAX_FINGERLINGS_PER_ACRE`, active-work-order harvest.
- `DEAD_FISH_NOT_SALEABLE` in `src/farmbench/engine/animal-enterprises.ts#sellFish` is intentionally defensive-only: harvest emits only A/B/C grades while mass mortality posts disposal debt and stamps the pond seam, so the guard stays refusal-only by design.
- Night settlement unconditional and additive for pond-free runs; health floor 30, survival floor 40, growth cap 120 are intentional clamps.
- `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` re-price persisted lots and structures; no fish-lot duplication path found.
