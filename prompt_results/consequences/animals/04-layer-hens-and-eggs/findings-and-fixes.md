# Findings and fixes — layer hens and eggs

Severity: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass or material valuation failure; Medium = partial mechanic or hidden state; Low = localized schema/document/helper drift.

## L-1 — Critical — egg-chore collection mints value without consuming accrued units or provenance

**Finding.** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` reads `productUnits` (line 241), computes `dozens` from `Math.floor(available / 12)` (lines 288–292), writes `patch.eggsCollectedDozens` (line 300), and pushes a lot `{ id: 'EGG-CHORE-<herdId>-<year>-<day>', productId: 'eggs', quantity: dozens * 12, valueCents: dozens * EGG_CENTS_PER_DOZEN, grade: 'A' }` (lines 303–315) — but writes the unchanged `productUnits` back onto the herd (line 368) and stamps no `origin`/`sourceHerdId`. The correct parallel path `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` uses `#resolveProductUnitDraw`, `#decrementProductUnits`, `#eggLotGrade` and an `origin` object (lines 1770–1820), and `src/farmbench/engine/automation-effects.ts#autoEggCollection` also decrements units. Caller chain: `TOOL_REGISTRY` → `speciesHusbandryToolEntries` → `perform_species_chore` → `performSpeciesChore`. Persisted before/after: `productUnits` = 60 before and 60 after a 700c collection that creates a 48-egg `valueCents: 1280` lot; on the next day the same units are still there, so a second day-unique lot is minted. Ledger/NAV effect: the 700c labour cost posts, the untraceable lot's `valueCents` is still included in inventory valuation by `computeNav`, so NAV inflates without a corresponding sale; the lot is unsaleable via `#traceabilityComplete = false` → `TRACEABILITY_INCOMPLETE`, which limits cash mint but not NAV mint. Evidence class: source-verified.

**Fix.** In `performSpeciesChore`, replace the local lot construction with the shared collection seam: compute `eggLotGrade(herd, state)`, call `decrementProductUnits(herd, 'eggs', bucketBefore, dozens * 12)`, and stamp `origin: { herdId, day: clock.day, yearIndex: clock.yearIndex }`. Reuse the existing once-per-day guard and refuse when `productUnits` cannot cover the dozens.

**Positive regression.** Register `H-001`, accrue ≥12 units, call `perform_species_chore choreId=collect_eggs`: exactly one lot with `origin.herdId === 'H-001'`, `grade === 'B'` when `shellQualityPct < 80`, `productUnits` reduced by the lot quantity, labour 700c posted once, `computeNav` increases by the lot's real value only.

**Negative regression.** Call `collect_eggs` twice in the same day → `PRECONDITION_FAILED`; call again the next day with 0 accrued units → `INSUFFICIENT_PRODUCTION`; assert `productUnits` never goes negative and no `EGG-CHORE-*` lot has zero quantity.

## L-2 — High — no time-based egg grade decay or cold-chain/storage state

**Finding.** Exhaustive search of `src/farmbench/engine/*.ts` and `src/farmbench/tools/**` finds no egg storage temperature, egg age, cold-chain break or time-based grade-decay symbol. The only shell-quality writers are `src/farmbench/engine/poultry.ts#startForcedMolt` (−6, floor 60) and `#advanceLayerProgramNight` (+4 after `MOLT_RECOVERY_DAYS`). `src/farmbench/tools/livestock/registry-livestock.ts#eggLotGrade` grades only by shell quality and housing at collection; `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier` reads the active laying batch, not a stored lot. This is the gap the prompt explicitly asks to report rather than invent. Evidence class: source-verified (absence verified by search).

**Fix.** Add a dependency-free egg-storage constant module and a persisted `storedYearIndex`/`storedDay`/`storageTempC` seam on egg inventory lots; a Night sweep derives a grade haircut and a failed-cold-chain notice, and `sellLivestockProduct` consumes that settled lot grade instead of re-deriving from the flock.

**Positive regression.** Hold a lot for N days above the safe temperature: published grade drops from A to B/C, sale cash drops by the canonical `GRADE_DISCOUNTS` delta, and an observation names the lot and enabling tool.

**Negative regression.** A caller `eggPremium`/`grade` argument cannot raise the stored grade; a replay of the same storage days cannot double-decay or double-post a notice.

## L-3 — High — shell-quality discount disappears when no laying batch is active

**Finding.** `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier` returns `1` when `flocks.length === 0` (no batch in `phase === 'laying'` with `birdCount > 0`). After a forced molt, depopulation or a finished lay cycle, stored eggs lose the shell downgrade entirely and price at the housing premium only, even though the lot was produced by a low-shell flock. Combined with L-1's unconditional `'A'` chore lot, a discarded/sick flock's eggs can be sold at a premium once traceability is supplied. Evidence class: source-verified.

**Fix.** Persist the settled shell grade on the lot at collection (`eggLotGrade` already computes it) and have `sellLivestockProduct` take `Math.min(flockShellMultiplier, lotShellMultiplier)` rather than defaulting to 1 when the flock is gone.

**Positive regression.** Collect eggs at shell 60, depopulate, then sell: the lot still prices at the 0.6 shell multiplier.

**Negative regression.** A caller cannot pass a clearing flag to restore the multiplier; a fresh healthy flock cannot upgrade an old low-shell lot.

## L-4 — Medium — no layer coop fire or feed/water spill consequence

**Finding.** No symbol in current `src/` models a coop/brooder fire, smoke taint of eggs, or a feed/water/manure spill with containment and cleanup cost for the layer enterprise. `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` and `#orderStandstill` are disease-only; litter decay in `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` must not be inferred as a spill. Evidence class: source-verified (absence).

**Fix.** Add a persisted poultry incident seam with structural damage, egg-lot smoke/contamination grade, repair/cleanup ledger postings and an observation with an enabling tool.

**Positive regression.** A fire incident removes real coop capacity, downgrades exposed egg lots and posts a bounded cleanup charge once.

**Negative regression.** No phantom spill can be inferred from litter decay alone; repeated incident calls cannot double-charge.

## L-5 — Low — species-chore tool description contradicts its handler

**Finding.** `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` describes `collect_eggs` as "counting only, no saleable lot", but `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` creates an `EGG-CHORE-*` inventory lot. `lat.md/livestock-systems.md#Species-specific husbandry` repeats the same "never mints units" claim. Evidence class: source-verified, plus committed-artifact for the lat text.

**Fix.** Update the tool description and lat text after L-1 is fixed so the documented behavior matches the actual collected-lot seam.

**Positive regression.** Tool schema description states that collection books a graded, origin-stamped lot and consumes accrued units.

**Negative regression.** No doc test or schema snapshot advertises "no saleable lot" while a lot-creating handler is registered.

## Verified as current (not findings)

- `HERD_HOUSING_CAPS.layer = 1500` (`src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`) and `HERD_CAPACITY_CAPS.layer = 1500` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS`) are duplicated by design; an agent cannot raise the cap with a tool argument.
- `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` requires an active reportable standstill, a reason and `CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate`; it pays `DEPOPULATION_INDEMNITY_RATE = 0.5` of removed value.
- `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` and `#livestockSaleEnablingTool` give every refusal a resolvable next action; `IGNORED_MOVEMENT_CLEAR_FLAGS` in `src/farmbench/engine/livestock-movements.ts` rejects caller clear flags.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` validates balanced entries and honours `onceKey`, and rejects postings to a closed period.
- The natural `POULTRY_HPAI_ANNUAL_RISK = 0.001` draw is gated behind `poultryHpaiDrawEnabled` and `realism_v1` (`src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`); under the default `standard` ruleset an HPAI catastrophe is operator-ordered. This is intentional comparability behavior, recorded as a coverage caveat, not a defect.
- `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` is advisory only; it is not the mortality settlement authority.
