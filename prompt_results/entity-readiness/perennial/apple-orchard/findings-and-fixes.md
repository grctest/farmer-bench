# Findings and fixes — Apple orchard block (`apple`)

Full rewrite against current source (HEAD `b170effb`). Each open finding was re-verified by direct read; items that no longer reproduce are under **Now fixed**. Ranked by severity; every finding has an exact file/symbol fix and positive/negative regressions.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). Evidence **source-verified** = direct read of current `src/`; **committed-artifact** = prior 2026-11-27 pack (IDs only); **runtime-probed: none**.

## Open findings (3, all Low)

#### P-05 — `blockStructureId` is module-private
`function blockStructureId(fieldId)` is non-exported (`engine/perennial-blocks.ts:179-181`). The id is correctly projected through `data.navAssetId` (`:292`) and handled internally by `removeBlock`/`get_perennial_status` (`tools/registry/perennial-blocks.ts:544`), so this is a symbol-exposure/doc issue only.
**Fix:** Export the helper if external verification is intended, or reference `data.navAssetId` in docs.
**Positive regression:** A consumer can compute `PERENNIAL-<fieldId>` from a field id.
**Negative regression:** No behaviour change; only documentation drift removed.

#### P-06 — Prompt's 'age-based salvage' premise is stale
`removeBlock` credits `structure.resaleValueCents` with `salvageBasis: 'structure-resale'` (`engine/perennial-blocks.ts:668,706`); the tool description says '(no age adjustment)' (`tools/registry/perennial-blocks.ts:442`). There is no age term in current source. This finding belongs to the prompt/doc premise, not current source.
**Fix:** Update the audit prompt to cite the current structure-resale basis; no engine change needed.
**Positive regression:** Removal after wear credits the decayed resale value, not establishment cost.
**Negative regression:** No age expression appears in `removeBlock` or `perennialBlockValueCents` (`:184-197`).

#### P-08 — Prompt's 'undepreciated block NAV' premise is stale
The structure is added at condition 100 (`engine/perennial-blocks.ts:272-279`) and contributes to `computeNav`, but `structuresWearNight` (`finance/household-night.ts:25-33`) decrements condition every 30 days through `applyStructureConditionWrite` (`machinery.ts:436-445`), which recomputes the resale basis. NAV declines with wear; the premise is stale, not a code defect.
**Fix:** Update the audit prompt and `lat.md/crops.md` to describe wear-adjusted block NAV; no engine change needed.
**Positive regression:** A fresh block contributes full establishment value at condition 100.
**Negative regression:** After 30 simulated days condition and NAV basis fall together and never below zero.

## Economic / disclosure (not a defect)

#### P-07 — No in-horizon monetization for `apple`
`age = yearIndex − establishedYearIndex + 1`; `harvestBlock` returns `NOT_BEARING` while age < 4 (`engine/perennial-blocks.ts:476-477`). A single 365-day run cannot bear apple. `get_perennial_profiles` publishes `noMonetizationPath: true` / `yearsToBearing: 4` (`tools/registry/perennial-blocks.ts:495,498`) and `get_perennial_status` publishes `paybackBeyondHorizon` plus warning (`:556-572`). No profitability claim is inferred from source alone.
**Fix:** None; keep the disclosure in both read tools and in `lat.md/crops.md`.
**Positive regression:** A new apple block shows `noMonetizationPath: true` before commitment.
**Negative regression:** A forged in-year `harvestBlock` still returns `NOT_BEARING` and mints no lot.

## Now fixed since the prior artifacts

- **P-01 (was Critical):** `tools/registry/perennial-blocks.ts:407-418` rejects non-finite, <0 or >1 `yieldScore` with `PRECONDITION_FAILED` and `advisory: true`.
- **P-02 (was High):** `engine/perennial-blocks.ts:453` stores `Math.min(1, round(score*100)/100)`, so harvest factors >1 cannot breach `assertCropAnimalCareState`'s ≤1 bound. **source-verified**.
- **P-03 (was Medium):** `tools/registry/perennial-blocks.ts:203` reads `stringArgAny(input, 'cropId', 'crop', 'crop_id')`. **source-verified**.
- **P-04 (was Medium):** `ownerHourGateDisclosure` (`:89-107`) publishes `ownerHourGate: 'advisory'`, `enforced: false`, reason and per-action hours; the no-cap behaviour is no longer hidden. **source-verified**.

## Previously resolved premises

`FIELD_OCCUPIED` guard (`:233-242`), `DUPLICATE_LOT`/advisory-aware `ALREADY_HARVESTED` guards (`:478-488`) are present; strawberry's provisional tag is advisory-only and accelerates no profile.
