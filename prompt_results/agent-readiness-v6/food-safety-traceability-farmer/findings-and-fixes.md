# Findings and fixes - food safety traceability

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## H-37-1 - Medium (recharacterised from High) - Raw-lot withdrawal fallback depends on a species map

- **Evidence (SV):** `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` (lines 74-99): with `sourceHerdIds` supplied it probes only those herds; with none it falls back to every herd whose species is in `PRODUCT_RESIDUE_SPECIES[productId] ?? []`. Processed products without source herd ids return `false` (lines 86-89).
- **Correction to the prior note:** the fallback does **not** miss a withdrawal for a mapped raw product - it is species-wide and therefore over-blocks. The real hole is an **unmapped** product id: the empty species list matches no herd, so a treated animal's product can pass. Processed goods with incomplete lineage are a second hole (returns false).
- **Impact:** a caller that omits lineage can either over-block (mapped) or miss (unmapped/processed). Medium, not High, because the mapped common case is conservative.
- **Fix:** resolve the species from the lot's catalog product (fail closed when unknown) and, for processed goods, require source herd ids or refuse with `TRACEABILITY_INCOMPLETE` and `enablingTool: file_log_entry`.
- **Positive regression:** a treated dairy herd's raw milk lot with no lineage is blocked; a processed lot with incomplete lineage is refused.
- **Negative regression:** a clean lot from an untreated herd is not blocked by another species' treatment.

## F37-02 - Low: no gap found in the residue draw

- **Evidence (SV):** `#residueTestOutcome` keys the `events` stream on `productId:lotId`, so a retry cannot reroll and a different lot draws independently; the fee and fine are published constants.
- **Impact:** none; recorded to show the tested path was checked.
- **Fix:** none proposed.
- **Positive regression:** two retries of a failing lot give the same result and one fine.
- **Negative regression:** a new lot gets its own draw.

## F37-03 - Low - Egg contamination read has two possible sources

- **Evidence (SV):** `#eggLotContaminationShare` reads `storageQuality.eggContaminationPct` or the lot field, and any positive share is refused (`EGG_LOT_CONTAMINATION_REFUSAL_SHARE` zero), with `dispose_contaminated_eggs` as the cure.
- **Impact:** two sources for one persisted truth could disagree after a storage move.
- **Fix:** read only the storage-quality field and clamp once at intake.
- **Positive regression:** a contaminated egg lot is refused with the disposal tool.
- **Negative regression:** a cleaned lot is saleable and disposal is refused.
