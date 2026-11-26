# Stage 1 — Identity, catalog and discovery

**Stage verdict: Partially functional.** The `sugar_beet` catalog row, schema ID, seed
population and coop terms load and are source-verified; the specialty/root memberships
and the quality-grade publication are not live agent-visible prerequisites.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| Catalog ID `sugar_beet`, name `Sugar beets`, root flag | `src/farmbench/catalog/data/crops/sugar_beet.json:2-3,72` | source-verified | Exposed |
| Loader resolves it | `src/farmbench/catalog/crops.ts#loadCropCatalog:10`, `#findCropDefinition:165` | source-verified | Exposed |
| Closed schema ID union includes it | `src/farmbench/catalog/schemas.ts#CROP_IDS:43,56` | source-verified | Exposed |
| 55,000 seeds/ac + 0.65 stand load | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop:207` (rate unit `seeds/ac` short-circuits at `#seedRateSeedsPerAcre:190`; band `:151-155`) | source-verified | Reachable |
| 1,550 °C-days, base 4.4 °C, no vernalization | `sugar_beet.json:4-10`; `crop-quality` GDD mirror `src/farmbench/engine/crop-zones.ts#ZONE_GDD_TARGETS:127` | source-verified | Exposed |
| Cooperative contract 4,800¢/t | `sugar_beet.json:64-68` (`basis: cooperative_contract`); market channel `src/farmbench/catalog/data/markets/markets.json:32-40` | source-verified | Effective |
| `CONTRACT_GATED_CROPS` live at harvest | `src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS:798-802` consumed by `src/farmbench/engine/crop-completion.ts:952-955` | source-verified | Effective |
| `SPECIALTY_CROP_IDS` membership | `src/farmbench/catalog/crops.ts#SPECIALTY_CROP_IDS:153`, `#isSpecialtyCrop:173` — **no callers** | source-verified | Effective (fails) |
| `root_crop` flag live | validated at `src/farmbench/catalog/loader.ts:430-433`; no gameplay consumer | source-verified | Effective (partial) |
| Guide/window exposure | `src/farmbench/tools/registry/observability.ts#getCropGuide:774-879` (generic stages `:825-832`; `gddTarget :787`); `#getFieldStatus:182-375` | source-verified | Observable (fails for sugar/tare) |

## Full trace

- **Public tool / action + schema**: `get_crop_guide` (`observe` domain, phase `*`, `action: 'get_crop_guide'`, args `crop|cropId|crop_id`) at `observability.ts:774-879`; `get_field_status` (`observe`, `*`, `field_ids[]`, `include_zones`, `cursor`, `limit`) at `observability.ts:182-375`. Schemas are assembled by `src/farmbench/tools/registry.ts#exportToolSchemas:586-598` from `providerVisibleTools():520`, aliases by `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:206` / `#normalizeToolArgKeys:276`.
- **Registration / availability predicate**: single entry each in `observability.ts`; `availableToolsForState()` at `registry.ts:498-517` applies phase and prerequisite; both are phase `*`, no prerequisite, so always visible. No duplicate/shadow registration found (SV).
- **Handler**: `getCropGuide.invoke` reads `ZONE_GDD_TARGETS[crop]` (1550 for sugar_beet) and returns a hard-coded `bulletin.stages = ['planted','emergence','vegetative','flowering','grain_fill','mature']` (grain ladder). `getFieldStatus.invoke` projects soil/stand/trafficability/stone/compaction/plow but no sugar/tare.
- **Engine mutation**: none — read-only tools.
- **Scheduler / Night caller**: none.
- **Persisted state + invariants**: reads `FarmState`; `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`) validates field/stand shape on tick and persisted reads (SV).
- **Observation / alert**: the observation itself; `rootHoldingAlerts` (`crop-quality.ts#rootHoldingAlerts:216`) feeds `observe.ts:264` but is a holding-window alert, not a grade preview.
- **Ledger / NAV settlement**: none at this stage.
- **Evidence class**: all source-verified; the seed-3 profitability context is committed-artifact (README.md:3-5).

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | One registry entry each; correct observe domain; exported (SV). |
| Reachable | Pass | 55k seeds/ac and 0.65 stand load through `seedPopulationForCrop` (SV). |
| Executed | Pass | Read tools return 200/OK (SV). |
| Effective | **Partial** | `CONTRACT_GATED_CROPS` is live (harvest factor), but `SPECIALTY_CROP_IDS`/`root_crop` are validation/metadata only (SB-05). |
| Observable/recoverable | **Fail** | No sugar content %, tare %, grade band, or root-bulking stage published (SB-01). |
| Settled/durable | Pass (n/a) | Identity is catalog-bound; no money here. |
| Repeatable/economical | Pass | Deterministic catalog load; economics deferred to stage 13. |

Findings: **SB-01**, **SB-05**, **SB-08** (dead `isSpecialtyCrop`), plus seed-metadata drift **SB-09** (`seedCountRow('sugar_beet', 25_000)` at `seed-populations.ts:76` contradicts the 55,000 rate, harmless today because the catalog rate uses unit `seeds/ac`).
