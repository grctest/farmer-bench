# Audit: grain-bin dust-fire farmer (v2)

**Verdict: Partially ready.** The entry gate, shared consequence path, read-only risk view, night spoilage curve and dust-fire loss are all live, and both `enter_bin` routes now record entries. The core gap is settlement: both sale paths overwrite a more severe `smoke_damaged` grade with `sample`, halving the intended dock on exactly the wet/burnt lots this lens cares about, and no grain-safety counterfactual proves the strategy pays.

**Lens:** hot humid grain and bin dust-fire/mycotoxin risk; the edge is cooling and drying grain so bins stay safe. Scope excludes field agronomy, livestock and energy except where a bin-safety decision changes grain value.

**Method:** original source re-analysis; non-test `lat.md/*.md` + root `README.md` for intent. No source/lat.md changes, no live model provider. `bun` unavailable, so claims are source-verified; profit evidence is the committed reference artifact.

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Risk score](stage-2-risk-score.md)
3. [Entry gating](stage-3-entry-gating.md)
4. [Dust-fire loss](stage-4-dust-fire-loss.md)
5. [Mycotoxin and spoilage](stage-5-mycotoxin-and-spoilage.md)
6. [Settlement](stage-6-settlement.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/environmental-systems.md#Worker safety` — bin-entry gates and dust/fire risk records.
- `lat.md/crops.md#Yield and harvest`, `lat.md/compliance-trade.md#Chain audit and verification` — grade, moisture and dockage.
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Markets and logistics`.

## Key source symbols

`bin-entry.ts#binDustFireRisk` (`src/farmbench/engine/bin-entry.ts:45`), `#performBinEntry` (:62), `#binSafetyStatus` (:124), `#recordBinEntry` (:173), constants `BIN_DUST_FIRE_LOSS_THRESHOLD`/`_SHARE` (:30,35); `drying.ts#mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:539`), `#wetBinSpoilageBu` (:145), `#grainNightShrinkLoss`; `registry/infrastructure.ts#get_bin_safety_status`; sale grade overrides in `markets-tool-sell-spot.ts:386-394` and `registry/logistics.ts:1023-1049`.

## Bottom line

**Works:** humidity-aware dust-fire score; confined-space gate recorded on both entry paths; allowed high-risk entry removes 2% of bushels, docks 10% of value and sets `smoke_damaged`; pre-entry `get_bin_safety_status` tool and `binDustRisk` in observation; wet-bin spoilage wired into the canonical night shrink; smoke_damaged priced in `GRADE_DISCOUNTS`.

**Broken for an agent:** sale regrade overwrites smoke_damaged with sample (0.15 vs 0.35 discount); dust score still reuses the mycotoxin curve with a hardcoded 20 °C at sale; dust-fire notice lacks an enabling tool; no grain-safety driver/counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and fix order.
