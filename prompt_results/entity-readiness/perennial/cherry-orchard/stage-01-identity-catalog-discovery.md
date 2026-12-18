# Stage 1 — Identity, catalog exclusion and discovery

**Result: fully functional. Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ ·
Effective ✓ · Observable ✓ · Settled/durable ✓ · Repeatable ✓ (identity/disclosure
has no economic cycle; the settlement stages it enables are audited separately).

**Evidence class:** source-verified throughout (no runtime probe).

## Evidence matrix

| Material claim | Source symbol / evidence | Class | Result |
|---|---|---|---|
| `cherry` loads with the documented facts | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.cherry` (chill 1000, dormant 355–65, thin 105–165, bearing 5, biennial 0.1, target load 68, 2,000,000¢/ac, prune 26,000¢/ac, thin 28,000¢/ac, 10,000 lb/ac, 90¢/lb) | source-verified | pass |
| `cherry` is a `PerennialCropId`; guards admit it | `#PerennialCropId = keyof typeof PERENNIAL_PROFILES`; `#isPerennialCropId` (`Object.hasOwn`); `#isTrainingSystem` (4 systems) | source-verified | pass |
| `get_perennial_profiles` exposes cherry honestly | `tools/registry/perennial-blocks.ts#perennialBlockToolEntries` order 150.85, phase `'*'`, `readOnly`, invoke maps all profiles with `noMonetizationPath: bearingAgeYears > 1`, `inHorizonSaleOutlet: null`, `yearsToBearing: 5` for cherry | source-verified | pass |
| Orchard ids absent from annual catalog | `src/farmbench/catalog/schemas.ts#CROP_IDS` (17 ids, no `cherry`/orchard id); `grep -r cherry src/farmbench/catalog/` empty; `#isCatalogCropId` pure membership | source-verified | pass |
| No `plant_crop` path accepts a block id | `tools/registry/field-work.ts:309-319` refuses a field with `perennialBlock` (`BLOCK_FIELD_OCCUPIED`, enabling `remove_perennial_block`); catalog guard above | source-verified | pass |
| Display facts are catalog/state-derived | profile read maps static profile fields plus `TRAINING_SYSTEM_FACTORS`; no caller-supplied label reaches the projected facts | source-verified | pass |
| Exactly one registration, provider-visible | `perennialBlockToolEntries` spread once at `tools/registry.ts#TOOL_REGISTRY` (line 159); `#TOOL_BY_NAME` throws on duplicates (908–917); `#isAgentAdmitted`/`#providerVisibleTools`/`#exportToolSchemas` admit these entries (none flagged `placeholder`) | source-verified | pass |
| State survives validation | `state/invariants-extra.ts:530-546` checks published crop id, training system, day 1–365, crop load 0–100, history ≤4 | source-verified | pass |

## Complete trace

- **Public tool / exact schema:** `get_perennial_profiles` — domain `field_work`,
  action `get_perennial_profiles`, phase `'*'`, `readOnly: true`, no hand-written
  `inputSchema` (provider schema from `fallbackInputSchema` with common identity
  keys only). `get_perennial_status` (150.8) lists live blocks. The establish
  tool's crop aliases `cropId`/`crop`/`crop_id` admit `cherry` through the
  `allOf`/`anyOf` required alternatives and `TOOL_ARG_ALIASES_BY_NAME`.
- **Registration and availability:** single ordered entry at
  `tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (order 150.85);
  no `available` or `prerequisite` predicate, so the read is phase-unrestricted.
  `TOOL_REGISTRY` is immutable after load; `TOOL_BY_NAME` rejects a second name.
- **Handler:** the `get_perennial_profiles` invoke builds `profiles` from
  `Object.entries(PERENNIAL_PROFILES)` and appends
  `ownerHourGateDisclosure(state)`; cherry's row includes both care windows,
  2,000,000¢/acre, 10,000 lb/ac, 90¢/lb, `noMonetizationPath: true`,
  `inHorizonSaleOutlet: null`, `yearsToBearing: 5`, and all four training systems
  with their yield/cost factors.
- **Engine mutation:** none — read-only.
- **Scheduler / Night caller:** none.
- **Persisted state and invariants:** identity fields (`cropId`,
  `trainingSystem`) are validated by `invariants-extra.ts#assertCropAnimalCareState`
  on every validated tick and persisted read; the profile table itself is a
  code-level constant.
- **Observation / alert:** `tools/registry/observability.ts:1985` attaches a
  `perennial` block to the crop guide for a perennial crop with
  `enablingTool: get_perennial_profiles`; `observe-alerts.ts#perennialPaybackAlerts`
  publishes the cherry payback warning.
- **Ledger / NAV settlement:** none at discovery; the NAV-bearing structure is
  created in stage 2 and priced in stage 9.
- **Exact source symbols:** `perennial-blocks.ts#PERENNIAL_PROFILES`,
  `#PerennialCropId`, `#isPerennialCropId`, `#isTrainingSystem`;
  `catalog/schemas.ts#CROP_IDS`, `#isCatalogCropId`;
  `tools/registry/perennial-blocks.ts#perennialBlockToolEntries`;
  `tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`,
  `#exportToolSchemas`.

## Notes

No finding. The "committed-artifact" CHANGELOG entries describing orchard
catalog exclusion are consistent with current source, but the exclusion is
established here from current `CROP_IDS` and the plant-field guard, not from
those entries. The five-year horizon consequence of this identity is tracked as
PC-01 (stage 5), not as an identity defect.
