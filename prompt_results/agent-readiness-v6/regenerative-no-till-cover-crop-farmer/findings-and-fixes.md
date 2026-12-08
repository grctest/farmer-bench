# Findings and fixes: regenerative no-till / cover-crop farmer

Fixed setup for every regression scenario: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

## R-01 (Low, source-verified)

- **File/symbol:** `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance` (`crop-plan.ts:253-267`) and `#postingFieldId` (`crop-plan.ts:23-27`).
- **Why:** the prompt's "still open F22-01" note says postings are matched by memo substring on `plan.fieldId`. Current source matches the structured `posting.fieldId` (`crop-plan.ts:267`), so F22-01 **does not reproduce**.
- **Exact fix:** none in code; mark F22-01 resolved and keep a regression that a memo containing another field's id does not alter this plan's variance.
- **Positive regression:** postings stamped for the plan's field are counted.
- **Negative regression:** a posting whose memo merely contains the field id but whose `fieldId` differs is not counted.
- Re-verified: `crop-plan.ts:23-27` (`postingFieldId` returns structured `posting.fieldId`), `:253-267` (`cropPlanLedgerVariance` filters on it) (source-verified). Fix assessment: Valid as written.

## R-02 (Low, source-verified)

- **File/symbol:** design map references (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`).
- **Why:** these documents do not exist under `lat.md/` (glob returned no files), so the prompt's implementation map is stale.
- **Exact fix:** point the map at current files (`tool-catalog.md`, `tool-plumbing.md`, `agent-memory.md`) or restore the named documents.
- **Positive regression:** every named doc resolves.
- **Negative regression:** a missing doc is reported rather than silently ignored.
- Re-verified: `lat.md/` currently contains no `agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md` or `navigation.md` (glob/read of the directory) (source-verified).
  Fix assessment: Valid as written.

## R-03 (Low, source-verified)

- **File/symbol:** `src/farmbench/engine/intercropping.ts#terminateIntercrop` (`intercropping.ts:455-466`).
- **Why:** the handler reads `biomassKgHa = field.forageKgHa ?? 0` but grants `profile.nitrogenCreditKgHa` unconditionally; biomass only affects residue. A cover terminated with little or no standing biomass still banks the full nitrogen credit, a small free-N leak bounded by the catalog constant and the seed cost.
- **Exact fix:** scale the nitrogen credit by the realized biomass fraction (e.g. `profile.nitrogenCreditKgHa * min(1, biomassKgHa / profile.expectedBiomassKgHa)`), or refuse termination below a minimum biomass with a specific code.
- **Positive regression:** a lush cover receives the full credit; a sparse cover receives proportionally less.
- **Negative regression:** terminating at minimum age with zero biomass never exceeds the full-profile credit.
- Re-verified: `intercropping.ts:455-468` - biomass is read at `:455` but `nitrogenKgHa = profile.nitrogenCreditKgHa` is banked unconditionally at `:459` (source-verified).
- Improved fix: `INTERCROP_PROFILES` has no `expectedBiomassKgHa` field - each profile publishes
  `forageKgHa` (`intercropping.ts:42-84`), so use `profile.forageKgHa` as the expected-biomass
  denominator (for `cover_mix` it is `COVER_MIX_FULL_BIOMASS_KG_HA`). Note `field.forageKgHa` is also
  reduced by cover grazing, so a grazed-then-terminated cover would receive proportionally less -
  that is correct for a biomass-scaled credit but must be documented. Keep the credit routed through
  `applyNutrients` so the nutrient-pool flux invariant still holds. Additional regression: graze a
  cover down and terminate it; the credit is bounded by the remaining biomass fraction.

---

## New findings (enhancement pass)

### NEW-01 (Medium, source-verified) - `cropPlanLedgerVariance` is not field-scoped on either side

- **File/symbol:** `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance` (:253-288);
  `#withPostingFieldId` (:29-41); `src/farmbench/engine/crop-completion-harvest.ts` (:284, :325).
- **Why:** `realizedCostCents` only sums postings that carry `fieldId`, and the sole writer of
  `posting.fieldId` is `withPostingFieldId` in the harvest completion path (stone damage and rock
  ingestion repairs at `crop-completion-harvest.ts:284`, `:325`). Seed, fertilizer, spray, fuel,
  labour and hauling postings never carry it, so `costVarianceCents` compares a tiny repair subset
  against the plan's full budget. Separately, `realizedLotValueCents` sums every inventory lot whose
  `productId === plan.cropId` (`crop-plan.ts:276-278`) with no field, lot-provenance or year filter,
  so two plans for the same crop on different fields both count the same lots.
- **Exact fix:** attribute every field-attributable posting at its source (or by the work order that
  produced it) and scope realized lot value by the plan's field/year through lot provenance (lot ids
  and harvest records already carry field identity); alternatively return a per-field allocation.
- **Positive regression:** two fields plant the same crop; each plan's `marginVarianceCents` uses
  only its own field's postings and lots, and input costs (seed/fertilizer/spray) appear in
  `realizedCostCents`.
- **Negative regression:** a harvest on the second field does not change the first plan's realized
  cost or lot value.

---

## Enhancement pass summary

| Finding | Disposition |
|---------|-------------|
| R-01 | Confirmed (source-verified) - F22-01 does not reproduce |
| R-02 | Confirmed (source-verified) - named design-map docs absent from `lat.md/` |
| R-03 | Confirmed (source-verified); fix improved (`expectedBiomassKgHa` does not exist) |
| NEW-01 | New Medium - plan variance not field-scoped |

Counts: confirmed 3, corrected 0, invalidated 0, new 1.
