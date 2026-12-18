# Stage 2 — Field risk: does a head-blight-timing adjustment persist onto the harvested lot?

**Question (prompt §3.2):** does a head-blight-timing adjustment from the growing season persist
onto the harvested lot?

**Verdict: WORKS for the small-grain persona (barley/wheat); incomplete for corn (finding F3).**

## What works (source-verified)

- `applyHarvestCompletion` (`src/farmbench/engine/crop-completion-harvest.ts`) resolves
  `completedHarvestSprays` (`:1100`) and for `winter_wheel`/`barley` (`:1121`) computes
  `sprayedAtHead = fungicideSprayedAtHead({ sprays, headingOrdinal })` (`:1124-1132`). The
  heading ordinal is derived from the stand's persisted `predictedFloweringDay`, so a fungicide
  booked at the head stage inside the window earns protection — this is the "timing adjustment"
  from the growing season surviving to harvest.
- Field pressure is persisted truth, not a caller label: `diseasePressure = clamp(infectionPressure
  × leafWetnessShare)` (`:1133-1150`), using `PEST_PROFILES['fusarium_head_blight']` and the
  stand's `leafWetnessHours`.
- `fusariumTimingAdjustment` (`src/farmbench/engine/crop-quality.ts:2006-2031`) is the single
  authority: unsprayed pressure ≥0.5 → grade `sample` and value factor ≤0.70; sprayed-at-head →
  no downgrade. The result sets `diseaseGrade`/`diseaseFactor` on the lot
  (`crop-completion-harvest.ts:1156-1157`).
- For **barley**, `donRiskPct = round(diseasePressure × 100)` is stamped onto the lot
  (`:1158-1163`) and persisted in the minted lot (`:1438`). `maltingBarleyQuality` rejects
  `donRiskPct ≥ 50` or `fusariumRejected` to feed (`crop-quality.ts:1955-1959`).
- Zoned harvest mirrors the same rule: `crop-zone-commit.ts:473-499` stamps per-zone `donRiskPct`
  for `winter_wheat`/`barley`, so a zoned field carries the field risk into each zone lot.
- Pests compose through the single profile authority `profileForCropState`; spray-window advice
  (`CROP_SPRAY_WINDOWS`) and `spray_field` alerts are documented in
  `lat.md/precision-agronomy.md#Pest pressure` and `lat.md/crops.md#Yield and harvest`.

## What is broken (finding F3, Medium)

`donRiskPct` has only two harvest writers driven by disease pressure:
`crop-completion-harvest.ts:1159` (barley only) and `crop-zone-commit.ts:498`
(`winter_wheat || barley`). **Corn** — the canonical DON/vomitoxin-susceptible grain — never gets
a field Fusarium/DON stamp; `fusariumTimingAdjustment` returns neutral for any crop other than
winter wheat/barley (`crop-quality.ts:2011-2013`). A corn-focused "mycotoxin-susceptible grain"
enterprise therefore gets **no field-risk composition**: its mycotoxin index is driven only by
storage conditions, and the persona's stage-2 promise ("field Fusarium risk composes into the
index") is not met for corn.

This is a completeness/scope seam, not a blocker for a barley or wheat enterprise, which the
lens can fully exercise. It is reported because the prompt asks for a "mycotoxin-susceptible
grain enterprise" and corn is the most obvious such crop.

## How to fix

Extend the harvest paths to stamp field DON for corn (Gibberella/Fusarium ear rot) using the
existing `PEST_PROFILES` + `leafWetnessHours` + `infectionPressure` authority in
`crop-completion-harvest.ts` and `crop-zone-commit.ts`, then route the corn value/grade through
`fusariumTimingAdjustment` (or a published corn band). Alternatively, scope the tool-surface
guidance and counterfactual lens (F2) explicitly to `barley`/`winter_wheat` so the persona is not
invited to run corn expecting field-DON composition.

**Intent cited:** `lat.md/precision-agronomy.md#Pest pressure` ("`donAdjustedMycotoxinRisk` is the
single DON-composition authority"), `lat.md/crops.md#Yield and harvest`.
**Evidence:** source-verified; no runtime probe.
