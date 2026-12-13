# Findings and fixes - mycotoxin / PHI downgrade

Severity: **High** = wrong money or blocked loop; **Medium** = unrecoverable state or inconsistent policy; **Low** = reporting/doc mismatch. Evidence is source-level with live-caller chains; no runtime probe was run (rerun rules).

## F-15-01 - Medium - PHI breach is priced on whole-field harvest but hard-blocks zoned harvest

**Evidence.** `src/farmbench/engine/crop-completion-harvest.ts:646-667` sets `phiViolated`, line 1334 forces grade `sample`, lines 1645-1671 record a `spray_label` violation. `src/farmbench/engine/crop-zones.ts:1279-1283` throws `ZONE_PHI_BLOCKED` for the same breach and line 1341 declares `phiViolated = false` by construction.

**Impact.** Identical agent behaviour has two different consequences depending on the settlement path; the agent cannot learn one policy. Docs do not state which is intended.

**Fix.** Share one policy: either stamp+price in `crop-zones.ts` or block in `crop-completion-harvest.ts`. Document it in `lat.md/compliance-trade.md`.

## F-15-02 - Medium - A residue-failed lot has no cure or disposal path

**Evidence.** `lot.residueTestResult` is persisted by `withPersistedResidueResults` (`src/farmbench/engine/food-safety.ts:354-373`) and never cleared (grep over `src/` shows only reads/writes, no delete). Disposal tools exist only for contaminated eggs (`src/farmbench/tools/registry/species-husbandry.ts:113`) and expired finished goods (`src/farmbench/tools/registry/value-added-processing.ts:299`). `RESIDUE_REJECTED` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:884-919`) names no enabling tool.

**Impact.** One failed screen permanently condemns a lot: it can never be sold, donated, processed or disposed, and occupies storage for the rest of the 365-day run. This is a dead end, not a priced consequence.

**Fix.** Add a once-keyed paid disposal (or verified re-test after a clearing action) for residue-failed lots, mirror it in `disposeContaminatedEggs`, and return it as `enablingTool` in `RESIDUE_REJECTED`.

## F-15-03 - Low - Mycotoxin sample cap silently skips products without a test-weight band

**Evidence.** `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` computes `suspect = band !== undefined && mycotoxinRisk >= threshold`, where the band comes from `publishedTestWeightBandForCrop` (grain/oilseed only). Hay, roots, produce and honey publish a risk index in observation (`observe-views.ts:884-929`) but can never be capped.

**Impact.** An agent sees an alarming risk number that has no settlement consequence for those handling classes; for hay (a mould-prone product) there is no priced cap at all.

**Fix.** Encode per-class applicability in `effectiveGradeForLot`, and either extend a published band to hay or document that forage risk is priced only through storage loss.

## F-15-04 - Low - Traceability gates livestock/processed sales but is advisory for grain lots

**Evidence.** Hard gate: `src/farmbench/tools/livestock/registry-livestock-sales.ts:769-782`; processing: `src/farmbench/engine/value-added-processing.ts:549`. Advisory only: `observe-views.ts:946`, `quotes.ts:641`, `w3-read-tools.ts:455`, `food-safety-residue-lab.ts:134`. `settledLotPriceCents` does not read traceability, and `food-safety.ts:383-387` explicitly says not to add it as a grain sale gate.

**Impact.** `lat.md/compliance-trade.md` says traceability gates "animal and crop sales"; grain sales are not gated, so the doc overstates. An untraceable purchased/processed lot can still be sold.

**Fix.** Narrow the doc sentence or add the gate to grain outlets with an enabling tool.

## F-15-05 - Low - Residue results are persisted before the sale is accepted

**Evidence.** `src/farmbench/tools/registry/markets.ts:1017-1053`: `residueOutcome` is computed and `withPersistedResidueResults` applied, then `sellLivestockProduct` runs; if it returns non-OK the persisted results remain in the returned state.

**Impact.** A sale that fails for an unrelated reason (lien, withdrawal) can stamp a failed residue result on the lot, which then triggers F-15-02's permanent dead end without any sale or fine.

**Fix.** Persist only after the sale path accepts the lot, or discard the stamped results when the sale returns a non-residue failure.
