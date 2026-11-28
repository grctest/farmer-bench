# Stage 2 — Yield and protein setup

Design intent: `lat.md/nutrient-herd-detail.md` describes nitrogen uptake feeding a season quality outlook alongside yield.

Current source: `yieldPotential` is defined at `engine/yield.ts:17` and called by `crop-completion.ts:947,1009` and `crop-zones.ts:473`; it inputs fertility/weather and returns yield only. The quality fold is a separate `yieldWithDailyQuality` (`yield.ts:27-32`) multiplier applied to biological yield. Nitrogen/protein setup is carried by `field.proteinInputs` (`crop-completion.ts:1803`) into `barleyProteinPctFromNitrogen` (`:1806`).

Verdict: **works with a naming caveat (F16-02, Medium).** Fix: document the two-step chain (`yieldPotential` → `yieldWithDailyQuality`) in `lat.md/nutrient-herd-detail.md#Uptake shapes` rather than claiming `yieldPotential` is quality-calibrated. [source-verified]
