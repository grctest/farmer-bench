# Stage 5 — Bloom pollination (high-input premium flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**; a source-derived zero is shown.

**Scope:** `assess_hive_siting` and `manage_livestock` species `apiary`, then `requiredHivesPerAcre`, `pollinationFactor`, `apiaryBloomActive`, `bloomSprayHiveRisk`; verify bloom-busy hives change stem set/grade and a spray in bloom is blocked or penalized.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` (`assess_hive_siting`); `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | source-verified | Apiary tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `species`/`action` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Species validated. |
| Handler | `src/farmbench/engine/apiary-gates.ts#contractBloomSpray:126`; `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` | source-verified | Contract/bloom-spray gate live. |
| Engine mutation | `src/farmbench/engine/bees.ts#pollinationFactor:568`, `#requiredHivesPerAcre:528`, `#apiaryBloomActive:556`, `#bloomSprayHiveRisk:543`, `#POLLINATION_EFFECT_SENSITIVITY:490`; `src/farmbench/engine/bees.ts#CROP_POLLINATION:509-525` | source-verified | Factors live but keyed by crop. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Apiary night passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts` (apiary contracts) | source-verified | Bounded hive placements. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Bloom alerts for supported crops. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Hive placement fees post cash. |

## Positive path

Generic pollination is live: `CROP_POLLINATION:509-525` maps hives/acre and sensitivity for pumpkin, canola, sunflower, potato, soybean, apple, almond, buckwheat, cucumber, melon, berry, alfalfa, dry_bean, sugar_beet and cover_mix; `pollinationFactor:568` and `bloomSprayHiveRisk:543` are live factors; `apiaryBloomActive:556` marks bloom windows; and `contractBloomSpray:126` gates spray-in-bloom.

## Negative / guard path

The flower seam is absent: `CROP_POLLINATION:509-525` has no flower id, so `requiredHivesPerAcre('flower') === 0` and `pollinationSensitivity('flower') === 0` (`bees.ts:528-535`). Consequently `bloomSprayHiveRisk` (`bees.ts:543-553`) returns `false` even with hives and a bloom spray, because its first term requires sensitivity > 0. A spray inside a flower bloom is neither blocked nor penalized. Source-derived arithmetic proves the zero factor; it does not prove any dispatcher path succeeds. There is no flower pollination contract type in `specialtyMarketToolEntries:368`.

## Findings

- **HF-03 (Critical):** add a `flower` entry to `src/farmbench/engine/bees.ts#CROP_POLLINATION:509` with hives/acre and sensitivity, and a flower pollination contract in `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries:368`; see [findings-and-fixes.md](findings-and-fixes.md).
