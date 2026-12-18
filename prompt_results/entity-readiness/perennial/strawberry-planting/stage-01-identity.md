# Stage 1 — Identity, catalog exclusion and discovery

**Result: fully functional.** Evidence: **source-verified** (no runtime probe). Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon (declared only).

## Complete trace

- **Public tool / action / schema.** `get_perennial_profiles` (`src/farmbench/tools/registry/perennial-blocks.ts:553–608`), domain `field_work`, action `get_perennial_profiles`, phase `'*'`, `readOnly: true`, no hand-written `inputSchema` → generated closed schema from `input-schema-fallbacks.ts#fallbackArgKeysFor` (1401–1420) + `COMMON_TOOL_ARG_KEYS` (1199+). Its result maps every `PERENNIAL_PROFILES` entry, publishes care windows, `bearingAgeYears`, cost/yield/price, `trainingSystems`, `noMonetizationPath`, `inHorizonSaleOutlet`, and attaches `FAST_BEARING_PERENNIAL_PROVISIONAL` to strawberry (593–595).
- **Registration / availability.** Spread once via `perennialBlockToolEntries` at `tools/registry.ts:159`; `TOOL_BY_NAME` throws on duplicate names (908–917); `providerVisibleTools` admits non-placeholder tools (968–970); `availableToolsForState` (1054–1088) applies phase/availability/prerequisite gates only — no perennial-specific hidden-state predicate, so the read is visible from the opening state.
- **Handler → engine.** `PERENNIAL_PROFILES.strawberry` (`engine/perennial-blocks.ts:183–198`): label `Strawberry planting`, `chillHours: 400`, `dormantStartDay: 340`, `dormantEndDay: 60`, `thinStartDay: 90`, `thinEndDay: 150`, `bearingAgeYears: 1`, `biennialStrength: 0.05`, `targetCropLoadPct: 75`, `establishmentCostCentsPerAcre: 600_000`, `pruneCostCentsPerAcre: 12_000`, `thinCostCentsPerAcre: 18_000`, `yieldLbPerAcreAtBearing: 14_000`, `priceCentsPerLb: 110`. Type guards `isPerennialCropId` (264–266, `Object.hasOwn`) and `isTrainingSystem` (269–271) admit `strawberry` and all four systems in `TRAINING_SYSTEMS` (234–239).
- **Catalog exclusion.** `src/farmbench/catalog/schemas.ts#CROP_IDS` (44–62) lists 17 annual crops and does **not** contain `strawberry`; `isCatalogCropId` (92–94) is the closed membership test behind catalog-validated planting/sale paths. `plant_crop`/`plant_field` therefore cannot accept a block id; `tools/registry/field-work.ts:309` refuses field work on a block field.
- **Display facts state/catalog-derived.** Every number above comes from the profile object or the persisted block (`get_perennial_status` 619–703, `perennialBlockView` 1524–1602); no caller-supplied label enters the profile read. `get_perennial_profiles` adds the `ownerHourGateDisclosure` from `PERENNIAL_OWNER_HOURS` (31–33) and `OWNER_OPERATOR_BANDS`.
- **Provenance.** `FAST_BEARING_PERENNIAL_PROVISIONAL` (206–213) is registered at `catalog/provisional.ts:892–900` and `catalog/source-register.ts:1424–1439` (`confidence: 'low'`, `tolerancePct: 50`, `retrievedAtIso: null`) — committed-artifact evidence of an explicitly unverified estimate.
- **Invariants.** `invariants-extra.ts:530–547` checks the persisted block's crop id/training system on every validated tick and persisted read.

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed | ✓ | Exactly one `get_perennial_profiles` entry (registry.ts:159, TOOL_BY_NAME uniqueness 908–917); phase `'*'`, readOnly; generated schema admits discovery args. |
| Reachable | ✓ | No `available`/`prerequisite` guard; `availableToolsForState` admits it from the opening state. |
| Executed | ✓ | Handler returns `{state, code:'OK', data}`; dispatcher `invokeToolCore` (1084+) normalizes/validates (1361–1362) and projects results; no state mutation for a read. |
| Effective | ✓ | Profile facts are the engine authority consumed by `establishBlock`, `harvestBlock`, `perennialBlockFactor` and both status tools. |
| Observable / recoverable | ✓ | Read is unconditional; no rejection path needed. |
| Settled / durable | n/a | Read-only; profile constants are code-level and durable across ticks. |
| Repeatable / economical | n/a | Read-only; economics are covered in stage 12. |

## Caveat (PS-05, Low)

`chillHours: 400` has no production consumer (repo-wide search shows only the five literal declarations at perennial-blocks.ts:116,132,148,164,185) and is not published by `get_perennial_profiles` (567–604). The dormant gate is a day-window test (`pruneBlock` 524–526). This does not block the loop but leaves the advertised "400 chill hours" identity inert — see [findings-and-fixes.md](findings-and-fixes.md#ps-05-low).
