# Stage 2 — Harvest capacity (honey-humidity storage)

**Intent.** Extraction capacity must be real, gating how much honey enters storage (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** `apiary-quality.ts#harvestCapacity:817` and `#extractionLabour:178` (one worker-day per `HONEY_EXTRACTION_KG_PER_WORKER_DAY`) are live. `manageBeesExtraction` (`registry-livestock-bees-actions.ts:1306`) creates graded lots; `manage_bees harvest` is routed through the apiary action registry.

**Runtime probe [R].** Extraction cost scales with kg; capacity is enforced against honeyKg, so a drought-suppressed crop yields less extractable honey (see stage 3/4 of the drought lens).

**Findings.** No open finding at this stage — capacity, labour and lot creation are real state mutations and settle to inventory. Previously reported concerns are resolved and remain live.
