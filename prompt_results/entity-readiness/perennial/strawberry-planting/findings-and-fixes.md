# Findings and fixes — Strawberry planting (`strawberry`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- Score validation at the tool boundary (`tools/registry/perennial-blocks.ts#harvest_perennial_block`) rejects non-finite/<0/>1 `yieldScore`, and `engine/perennial-blocks.ts#harvestBlock` clamps the stored factor to <=1.
- The `crop_id` alias is admitted (`tools/registry/perennial-blocks.ts:203`) and `ownerHourGateDisclosure` publishes `ownerHourGate: 'advisory'`, `enforced: false` with a reason.
- Frost/chilling authority is exported and live: `VERNALIZATION_REQUIRED_CHILLING_HOURS` (`phenology.ts#`), `FROST_CROP_HARDINESS_C` (`water-rights.ts#`) and `frostPlantingGate` (`tools/registry-work-order-planting.ts:1242`) / `frostHarvestGateForField` (`water-operations.ts#`).
- ST-F1..ST-F4 are resolved: score validation/clamp, corrected no-age-adjustment description with resale credit, the `FAST_BEARING_PERENNIAL_PROVISIONAL` tag carried from `harvestBlock` through `sellPerennialFruitLot` and disclosed by `get_perennial_profiles`, plus the `crop_id` alias and owner-hour disclosure.

## Open findings

### ST-01 — High — Provisional yield/price is a marker with no settlement haircut

source-verified + committed-artifact. `engine/perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL` tags strawberry and `harvestBlock` marks the lot `provisional`, but `valueCents` uses the full 14,000 lb x 110c band; `catalog/source-register.ts` records the band as a plan estimate pending a sourced variety trial. No cash changes on the tag.

**Fix:** Apply an explicit provisional discount or calibration gate in `harvestBlock` and expose it in `sellPerennialFruitLot`, keeping `constantId` aligned with `catalog/source-register.ts`.

**Positive regression:** A calibrated variety-trial row exists and the provisional lot settles at the calibrated band.  
**Negative regression:** Before calibration a provisional lot cannot be reported as verified economics; the tag survives into the sale result.

### CH-06 family — Medium — NAV stand basis does not match `removeBlock` salvage

source-verified. `engine/scoring.ts#computeNav` via `crop-valuation.ts#perennialStandValueCents` differs from the `structure.resaleValueCents` credited at `engine/perennial-blocks.ts#removeBlock`.

**Fix:** Document the NAV-versus-salvage basis gap in `get_perennial_status` (`tools/registry/perennial-blocks.ts`) and reconcile `crop-valuation.ts#perennialStandValueCents` with `engine/perennial-blocks.ts#removeBlock` if parity is required; no settlement semantics change here.

**Positive regression:** A fresh block: stand NAV basis and structure-resale salvage agree; removal posts one cash/equipment entry.  
**Negative regression:** After wear: salvage is below the NAV basis and `assertStateInvariants` still holds; no double posting.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — `FAST_BEARING_PERENNIAL_PROVISIONAL` carries a first-year harvest through sale with profile disclosure; score/alias/owner-hour premises are fixed. The provisional yield/price band has no settlement haircut and the NAV/salvage basis gap remains.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
