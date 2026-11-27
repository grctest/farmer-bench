# Audit: grain-bin dust-fire farmer (v2)

**Verdict: Ready end-to-end.** Hot humid grain produces a real, actionable `binDustFireRisk`; unsafe entries are blocked; an allowed entry above the 60 threshold destroys 2% of bushels, docks 10% of lot value, stamps `smoke_damaged` and posts a balanced ledger loss; damp grain grades `sample` at sale and spoils nightly. All stages are live in current source.

**Lens:** hot humid grain and bin dust-fire / mycotoxin risk; the edge is cooling and drying grain so bins stay safe. Scope excludes field agronomy, livestock and marketing except where bin safety changes grain value.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads plus a Node 26 `--experimental-strip-types` runtime probe of pure helpers (no file writes, no live provider). `bun` is unavailable, so no full CLI season run; tags **S** = source-verified, **R** = runtime-probed.

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Risk score](stage-2-risk-score.md)
3. [Entry gating](stage-3-entry-gating.md)
4. [Dust-fire loss](stage-4-dust-fire-loss.md)
5. [Mycotoxin and spoilage](stage-5-mycotoxin-and-spoilage.md)
6. [Settlement](stage-6-settlement.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/environmental-systems.md#Worker safety` — confined-space entry hazards.
- `lat.md/crops.md` — grain moisture, drying, storage and spoilage.
- `lat.md/compliance-trade.md` — mycotoxin limits, smoke damage and dockage.
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md` — bin tools.

## Key source symbols

`src/farmbench/engine/bin-entry.ts#binDustFireRisk` (`:143`), `#performBinEntry` (`:160`), `#binSafetyStatus` (`:220`), `#recordBinEntry` (`:270`), `#BIN_DUST_FIRE_LOSS_THRESHOLD` (`:128`), `#BIN_DUST_FIRE_LOSS_SHARE` (`:133`), `#resolveBinEntrySafety` (`:56`); `drying.ts#binEntryAllowed` (`:1000`), `#mycotoxinRiskIndex` (`:751`), `#wetBinSpoilageBu` (`:202`), `#effectiveGradeForLot` (`:803`); `grade-discounts.ts#GRADE_DISCOUNTS` (`:21`); `tools/registry/operations.ts` bin-entry dispatch (`:602-646`).

## Bottom line

**Works:** all seven stages are exposed, reachable and consequential; caller-forged oxygen/harness/observer arguments are ignored; the counterfactual lens uses the exact `smoke_damaged` grade this engine emits.

**Gaps:** dust/fire loss only fires on a `bin_entry` action, never spontaneously on a hot humid night; the 20%-moisture/20 °C storage curve reaches the sample-grade 50 index at ~48 h, not at the 24 h end of the documented window; the nightly fire/spoilage effect is advisory until an entry or sale is invoked.
