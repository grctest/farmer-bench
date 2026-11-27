# Stage 2 — Harvest capacity (honey-humidity-storage)

**Intent.** Extraction must be a real capacity gate, not a notice (`lat.md/enterprise-economics.md#Apiary quality`).

**Source-verified chain.** `manage_bees action:harvest` → `tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney:62`: evening-only (`:68`), excludes rented colonies (`:75-82`), refuses colonies inside withdrawal (`:83-105`), requires a catalog `honey_extracted` product (`:106-119`). Capacity via `apiary-quality.ts#harvestCapacity:817`: `harvestableKg = min(honeyKg, extractionCapacityKg, storageCapacityKg)`; defaults `DEFAULT_EXTRACTION_CAPACITY_KG=200` and `DEFAULT_STORAGE_CAPACITY_KG=500` (`:15,18`), raised by per-seam `extractionCapacityKg`/`storageCapacityKg` (`:128-159`). Labour via `#extractionLabour:178` at `HONEY_EXTRACTION_KG_PER_WORKER_DAY=200`, charged to `labor/cash` (`:328-329`). Result code is `CAPACITY_EXCEEDED` when binding (`:366-369`), and unharvested honey stays in the supers (`:389`).

**Runtime probe:** `harvestCapacity({honeyKg:1000})` → `{extractionCapacityKg:200, storageCapacityKg:500, harvestableKg:200, extractionBinding:true, storageBinding:true}`.

**Verdict:** capacity is real, binding and cash-bearing; no finding at this stage.
