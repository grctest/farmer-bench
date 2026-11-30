# grain-bin-dust-fire-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Bin dust-fire risk, a hard entry gate with forged-argument rejection, recorded denials, entry-triggered loss, wet-bin spoilage, sample grading and single-authority discount settlement are all live in current source. Four gaps remain (2 Medium, 2 Low): no spontaneous Night dust-fire event, a mycotoxin-onset doc/calibration mismatch, a status-vs-settled temperature split, and a caller-supplied crusting flag. The prior smoke-damage overwrite item stays resolved.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: hot humid grain and bin dust-fire or mycotoxin risk

## Design docs read first

`lat.md/environmental-systems.md` — Worker safety and bin-entry hazards. `lat.md/crops.md` — Grain moisture, drying, storage, and spoilage. `lat.md/compliance-trade.md` — Mycotoxin limits, smoke damage, and market dockage. `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — bin and drying tool groups, schema fallbacks. root `README.md`.

## Key source symbols (source-verified)

- bin-entry.ts#binDustFireRisk (:143), #resolveBinEntrySafety (:56), #performBinEntry (:160-190), #recordBinEntry (:270-358, 10% value / 2% bushel / smoke_damaged)
- BIN_DUST_FIRE_LOSS_THRESHOLD=60 (:128), BIN_DUST_FIRE_LOSS_SHARE=0.1 (:133)
- drying.ts#mycotoxinRiskIndex (:751), #wetBinSpoilageBu (:202), #effectiveGradeForLot (:805), #binEntryAllowed (:1006), MAX_DRYING_AIR_TEMP_C=60 (:1036)
- crop-quality.ts#grainGradeAfterDrying (:1928) and grade-discounts.ts:43 (smoke_damaged 0.35)
- finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY (:65); lender.ts#warehouseReceiptKey (:146)

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Risk Score](stage-2-risk-score.md) · 3. [Entry Gating](stage-3-entry-gating.md) · 4. [Dust Fire Loss](stage-4-dust-fire-loss.md) · 5. [Mycotoxin And Spoilage](stage-5-mycotoxin-and-spoilage.md) · 6. [Settlement](stage-6-settlement.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 4 (2 Medium, 2 Low); 1 resolved since the prior audit

1. **Medium** — No spontaneous Night dust-fire event.
2. **Medium** — Mycotoxin onset documentation/calibration mismatch.
3. **Low** — Status view and settled entry can use different temperatures.
4. **Low** — Caller-controlled crusting flag suppresses a denial.
- **Resolved:** Smoke damage grade can be overwritten.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
