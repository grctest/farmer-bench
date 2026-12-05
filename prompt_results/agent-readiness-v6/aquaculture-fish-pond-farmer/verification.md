# 14 Verification (source-only; nothing executed)
No bash/tests/lat check/providers run. Seed 1 frame, single ruleset, default opening, 365 d recorded in every stage file.

## Symbol/caller map verified by grep+read
- Tools (7 pond tools + preview = 8 entries): `build_fish_pond` crop-animal-expansion.ts:472, `create_fish_harvest_work_order` :513, `stock_fish_pond` :549, `harvest_fish_pond` :582, `sell_fish` :658, `get_fish_pond_status` :699, `manage_fish_pond` :738, `advance_aquaculture_night` (read-only preview) :810. Exactly one registration each in `cropAnimalExpansionToolEntries`; phases M/A/E except status/preview `*`.
- Engine: `buildFishPond` animal-enterprises.ts:1118, `stockFishPond` :1222, `careForFishPond` :1469, `fishPondStatus` :395, `advanceAquacultureNight` :827, `createFishHarvestWorkOrder` :783, `harvestFishPond` :1304, `sellFish` :1574, `fishGrade` :385, `fishProvisionalPrice` :80, `FISH_CENTS_PER_LB=500` :64.
- Night caller: `createAquacultureSystem` systems.ts:112-122, unconditional inclusion :188, name list :144; canonical order tick.ts:41. Scheduler fish special-case scheduler/index.ts:2400-2407.
- Price authority: catalog/provisional.ts:838 `fish-cents-per-lb`; catalog/source-register.ts:1422 required constant; lat marketing-channels.md:139-143.
- Domains: `activeDomains` aquaculture branch active-domains.ts:31; `availableToolsForState` registry.ts:745 (fish tools carry no prerequisite predicate in entries read).
- Historical F14-01/02/03/05/06: prompt-cited as fixed; current-source observations (preview-only night tool, active-order harvest gate, scheduler fish exclusion) are consistent with closure — labelled historical+source-consistent, not runtime-probed.

## Not verifiable in this audit
Minified fallback-schema parity (`input-schema-fallbacks.json`); exact NAV bucket treatment of pond structures in scoring.ts/state/nav.ts; `get_enterprise_status` pond rows; `assertExpansionState` line-level aquaculture checks; runtime profitability/completion. No claim made on those.
