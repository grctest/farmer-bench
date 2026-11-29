# Findings and fixes — Grape vineyard block (`grape`)

Full rewrite against current source (HEAD `b170effb`). Open findings re-verified by direct read; items that no longer reproduce are under **Now fixed**. Every finding has an exact file/symbol fix and positive/negative regressions.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). Evidence **source-verified** = direct read of current `src/`; **committed-artifact** = prior pack (IDs only); **runtime-probed: none**.

## Open findings (3, all Low)

#### P-05 — `blockStructureId` is module-private
Non-exported `function blockStructureId` (`engine/perennial-blocks.ts:179-181`); id projected via `data.navAssetId` (`:292`) and used internally by `removeBlock`/`get_perennial_status` (`tools/registry/perennial-blocks.ts:544`). Symbol-exposure/doc issue only.
**Fix:** Export the helper or reference `data.navAssetId` in docs.
**Positive:** A consumer can compute `PERENNIAL-<fieldId>`. **Negative:** No behaviour change; drift removed.

#### P-06 — Prompt's 'age-based salvage' premise is stale
`removeBlock` credits `structure.resaleValueCents` with `salvageBasis: 'structure-resale'` (`:668,706`); tool description says '(no age adjustment)' (`tools/registry/perennial-blocks.ts:442`). No age term in source.
**Fix:** Update the prompt to cite the structure-resale basis; no engine change.
**Positive:** Removal after wear credits decayed resale. **Negative:** No age expression in `removeBlock`/`perennialBlockValueCents`.

#### P-08 — Prompt's 'undepreciated block NAV' premise is stale
Structure added at condition 100 (`:272-279`) contributes to `computeNav`, but `structuresWearNight` (`finance/household-night.ts:25-33`) decays condition every 30 days via `applyStructureConditionWrite` (`machinery.ts:436-445`); NAV declines with wear.
**Fix:** Update prompt and `lat.md/crops.md` to describe wear-adjusted NAV; no engine change.
**Positive:** Fresh block contributes full establishment value. **Negative:** After 30 days NAV basis falls and never below zero.

## Economic / disclosure (not a defect)

#### P-07 — No in-horizon monetization for `grape`
`harvestBlock` returns `NOT_BEARING` while age < 3 (`engine/perennial-blocks.ts:476-477`); a single 365-day run cannot bear grape. `get_perennial_profiles` publishes `noMonetizationPath: true`/`yearsToBearing: 3`/`inHorizonSaleOutlet: null` (`tools/registry/perennial-blocks.ts:495-498`) and `get_perennial_status` publishes `paybackBeyondHorizon` plus warning (`:556-572`).
**Fix:** None; retain disclosure. **Positive:** New grape block shows `noMonetizationPath: true`. **Negative:** Forged in-year harvest returns `NOT_BEARING`, mints no lot.

## Now fixed since the prior artifacts

- **P-01 (was Critical):** `tools/registry/perennial-blocks.ts:407-418` rejects non-finite/<0/>1 `yieldScore`.
- **P-02 (was High):** `engine/perennial-blocks.ts:453` stores `Math.min(1, round(score*100)/100)`; harvest factor >1 persists bounded.
- **P-03 (was Medium):** `tools/registry/perennial-blocks.ts:203` reads `'crop_id'`.
- **P-04 (was Medium):** `ownerHourGateDisclosure` (`:89-107`) explicitly discloses `enforced: false` when the seam is absent.

## Previously resolved premises

`FIELD_OCCUPIED` (`:233-242`), `DUPLICATE_LOT`/advisory-aware `ALREADY_HARVESTED` (`:478-488`) present; strawberry provisional tag accelerates no profile.
