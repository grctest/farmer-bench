# Verification — beef cow-calf

Seed/ruleset/scenario/horizon: not pinned by a runtime run; no fixed-seed dispatcher probe was performed. All stage conclusions are source-verified; `bun test` and the full check chain were not run.

Source-derived arithmetic: 283-day gestation and 343-day target calving interval fit a 365-day horizon with about 82 and 22 days of slack, and each spans roughly three of the four ~91-day phases (`engine/clock.ts#PHASES`). This proves feasibility, not dispatcher success.

Method: `TOOL_REGISTRY` → provider-visible/schema surface → `availableToolsForState` → `invokeTool` → handler → engine mutation → Night tick → observation → ledger/scoring → invariants; caller search for each named helper.

Source can prove: catalog identity and caps (`animals.json` 6–40, 150000¢; `HERD_CAPACITY_CAPS.beef_cow_calf=40`), ration (`SPECIES_RATIONS:68-72`), breeding gate and gestation (`BREEDING_WINDOWS:36-45`, `livestock-tick.ts:706`), colostrum window (`livestock-nutrition.ts:28,406`), growth 35/250/550/650 kg and 540 d (`livestock-growth.ts:99-110`), EPD authority (`livestock-genetics.ts:237,258`). It cannot prove a seeded calving within the run or herd profitability.

Severity rule: Critical/High/Medium/Low; regression scenarios in `findings-and-fixes.md`.
