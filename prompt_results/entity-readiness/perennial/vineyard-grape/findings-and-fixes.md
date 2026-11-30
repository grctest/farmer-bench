# Findings and fixes — Grape vineyard block (`grape`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- Score validation at the tool boundary (`tools/registry/perennial-blocks.ts#harvest_perennial_block`) rejects non-finite/<0/>1 `yieldScore`, and `engine/perennial-blocks.ts#harvestBlock` clamps the stored factor to <=1.
- The `crop_id` alias is admitted (`tools/registry/perennial-blocks.ts:203`) and `ownerHourGateDisclosure` publishes `ownerHourGate: 'advisory'`, `enforced: false` with a reason.
- Frost/chilling authority is exported and live: `VERNALIZATION_REQUIRED_CHILLING_HOURS` (`phenology.ts#`), `FROST_CROP_HARDINESS_C` (`water-rights.ts#`) and `frostPlantingGate` (`tools/registry-work-order-planting.ts:1242`) / `frostHarvestGateForField` (`water-operations.ts#`).
- Prior premise findings on private `blockStructureId` and 'age-based salvage' are documentation-only: the id is projected as `data.navAssetId` and `removeBlock` credits `structure.resaleValueCents` with `salvageBasis: 'structure-resale'` and no age term.

## Open findings

### P-07 — Medium — Multi-year bearing gate forbids an in-year grape sale

source-verified. `engine/perennial-blocks.ts#harvestBlock` rejects while age < 3; `get_perennial_profiles` publishes `noMonetizationPath: true`/`yearsToBearing: 3` and `get_perennial_status` publishes `paybackBeyondHorizon`. A single 365-day run cannot bear grape. Source-derived arithmetic, not a runtime claim.

**Fix:** No engine fix is warranted; retain the bearing gate and the `noMonetizationPath`/`paybackBeyondHorizon` disclosures in `get_perennial_profiles`/`get_perennial_status`, and classify the crop as a capital/NAV play.

**Positive regression:** At the bearing year index, `harvestBlock` passes the gate and mints exactly one `FRUIT-<fieldId>` lot.  
**Negative regression:** At year 0..N-1 `harvestBlock` returns `NOT_BEARING` and inventory is unchanged; a forged in-year call mints no lot.

### CH-06/P-08 — Medium — NAV carries a stand-basis value while removal credits depreciated resale

source-verified. `engine/scoring.ts#computeNav` values the stand via `crop-valuation.ts#perennialStandValueCents` (remaining-life net return capped at establishment cost), while `engine/perennial-blocks.ts#removeBlock` credits `structure.resaleValueCents` which decays under `structuresWearNight`. The two bases differ; one-shot each, no double posting.

**Fix:** Document the NAV-versus-salvage basis gap in `get_perennial_status` (`tools/registry/perennial-blocks.ts`) and reconcile `crop-valuation.ts#perennialStandValueCents` with `engine/perennial-blocks.ts#removeBlock` if parity is required; no settlement semantics change here.

**Positive regression:** A fresh block: stand NAV basis and structure-resale salvage agree; removal posts one cash/equipment entry.  
**Negative regression:** After wear: salvage is below the NAV basis and `assertStateInvariants` still holds; no double posting.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — establishment, training-system block creation, structure/bearing gates, observation and once-only settlement are live; the multi-year bearing gate blocks an in-year sale and the NAV stand basis differs from `removeBlock` resale credit.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
