# Audit: grain-bin dust-fire farmer (v2, re-run against current source)

**Verdict: works end-to-end; the remaining gaps are calibration, observability and an entry-only trigger.** Hot humid grain raises a real `binDustFireRisk`; unsafe entries are hard-blocked (forged oxygen/harness/observer ignored); an allowed high-risk entry destroys 2% of bushels, docks 10% of value, stamps `smoke_damaged` and posts a balanced ledger loss; damp grain spoils nightly and grades `sample` at sale.

**Lens:** hot humid grain and bin dust-fire / mycotoxin risk; cooling and drying grain so bins stay safe. Out of scope: field agronomy, livestock, marketing except where bin safety changes grain value.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads. Evidence: **[source-verified]**, **[runtime-probed]** (Node 26 `--experimental-strip-types`), **[committed-artifact]**. No live provider, no full CLI run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Risk score](stage-2-risk-score.md)
3. [Entry gating](stage-3-entry-gating.md)
4. [Dust-fire loss](stage-4-dust-fire-loss.md)
5. [Mycotoxin and spoilage](stage-5-mycotoxin-and-spoilage.md)
6. [Settlement](stage-6-settlement.md)
7. [Profit](stage-7-profit.md)
8. [Findings and fixes](findings-and-fixes.md)

## Key design docs

- `lat.md/environmental-systems.md#Worker safety` — confined-space entry hazards and dust-fire loss.
- `lat.md/crops.md` — grain moisture, drying, storage and spoilage.
- `lat.md/compliance-trade.md` — mycotoxin limits, smoke damage and dockage.
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md` — bin tools.

## Key source symbols (current line numbers)

`bin-entry.ts#BIN_DUST_FIRE_LOSS_THRESHOLD` (128), `#BIN_DUST_FIRE_LOSS_SHARE` (133), `#binDustFireRisk` (143), `#performBinEntry` (160), `#binSafetyStatus` (220), `#recordBinEntry` (270), `#resolveBinEntrySafety` (56); `drying.ts#wetBinSpoilageBu` (202), `#mycotoxinRiskIndex` (751), `#effectiveGradeForLot` (803), `#binEntryAllowed` (1000), `#aerateGrainLot` (1228); `crop-quality.ts#grainGradeAfterDrying` (1837); `grade-discounts.ts#GRADE_DISCOUNTS` (43); `tools/registry/operations.ts` bin dispatch (~602-673); `runner/lifecycle-drivers-environmental.ts` lens (~972-978).

## Bottom line

- **Works:** all seven stages exposed, reachable and consequential; caller-forged safety arguments rejected; one discount authority; smoke damage grade is now preserved through drying/aeration/sale.
- **Broken/missing for an agent:** no spontaneous Night dust-fire event; documented mycotoxin onset disagrees with the runtime curve; status and settled entry can read different temperatures; crusting remains caller-declared.
- **Resolved since prior run:** the "smoke damage grade can be overwritten" finding no longer reproduces — `grainGradeAfterDrying` preserves non-`high_moisture` grades and sale paths use `lot.grade`.
