# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Recovery tools are registered: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; admission `#availableToolsForState`; dispatch `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Treatment/health: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`, `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`.
- Cleanup: `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`.
- Repair: `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/shop.ts#shopToolEntries`.
- Drying/regrade: `src/farmbench/tools/registry/storage.ts#storageToolEntries`.
- Replant/resume: `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`.
- Cull/replace: `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`.
- Disposal: `src/farmbench/tools/registry/value-added-processing.ts`, `src/farmbench/tools/registry/manure.ts#manureToolEntries`.
- Damage states are reachable from live paths (disease, wet lots, worn machines, holds).
