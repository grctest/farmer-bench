# Verification

Re-verified and runtime-probed on 2026-12-29 against the current `src/`, `lat.md/` and catalog tree
(seed `1`, bun 1.5.0, no model provider).

## Evidence classes

| Layer | Class |
|---|---|
| Symbol anchors, exports, call sites, lat.md anchors | `source-verified` |
| Stages 1–5 through `createSession` + `invokeTool` | `runtime-probed` |
| `frost` event reachability across seeds | `runtime-probed` (seeded RNG replay) |

## Probe

- Script: [probes/root-frost-cellar-probe.ts](probes/root-frost-cellar-probe.ts)
- Command: `bun prompt_results/agent-environmental-readiness-v2/root-crop-frost-cellar-loss-farmer/probes/root-frost-cellar-probe.ts`
- Artifact: [probes/root-frost-cellar-probe-output.json](probes/root-frost-cellar-probe-output.json)
- Content hash (`canonicalHash` of the notes): `c7b2cc2cf98a89396d73c209716eeaf0871c26e974b765913c244bd37e842ec1`
- Seed `1`: 131 sub-zero nights (coldest day 310 at −10.9 °C); probe night day 276 at −6.8 °C.

Probe checks executed:

| Step | Result |
|---|---|
| `store_root_crop` (potato, 1,000 cwt, 7 °C / 92% RH) | `OK`, `clampProtectionBasis: unprotected`, band 4–10 °C / 90–95% RH |
| `get_observation` → `v6.rootLotQuality` | fields `id, cropId, grade, clampDays, clampHoldDays, frostProtected, storageLossPct, enablingTool` |
| `rootFrostExposureLossPct` table | −8→0.040, −5→0.025, −3→0.015, −1→0.005, 0→0, +3→0; protected → 0 |
| `rootCellarConditionMultiplier` table | 7/92→1.00, 20/92→2.20, 2/92→1.08, 7/60→1.60, absent→1.00 |
| Night at −6.8 °C, **no** `frost` event | 1000→1000 cwt, loss 0, 0 notices |
| Night at −6.8 °C, **active** `frost` event | 1000→966 cwt, value 1,200,000→1,159,200, loss 0.034, notice `NOTICE-ROOT-FROST-0-276-L-PROBE-POTATO` |
| Repeated frost nights | grade ladder US No. 1 → US No. 1 → US No. 1 → US No. 2 (0.1325) → US No. 3 (0.163) |
| `manage_storage action=protect_clamp` (1,200 c) then frost night | storability 0.86→0.95, `clampCondition: protected`, 1000 cwt unchanged, 0 notices |
| `configure_root_store` with `clampCondition: protected` | `OK`, `clampCondition` stays `null` |
| `store_root_crop` with `clampCondition: protected` | `clampProtectionBasis: caller-request-ignored`, `clampCondition` null, `ignoredArgs` echoed |
| `sell_spot` uncontracted potato | `HARNESS_ERROR`: `tool sell_spot returned unregistered result code NO_CONTRACT` |
| `sell_spot` after `sign_marketing_contract` (food_hub) | `OK`, 966 cwt × 1,156 = 1,116,696 c (exposed) vs 1,000 cwt × 1,197 = 1,197,000 c (protected); cash delta +78,902 c |

## Source symbol anchors (prompt §4)

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct` | yes | yes | yes | 2 |
| `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-quality.ts#rootCellarConditionMultiplier` | yes | yes | yes | 2 |
| `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | yes | yes | yes | 2 |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY` | yes | yes | yes | 2 |

Call-site trace:

- `applyRootFrostExposure` → `src/farmbench/engine/agronomy.ts:2409` (Night only,
  `context.completedClock.phase === 'night'`, `active: frost` from `agronomy.ts:1313`).
- `rootFrostExposureLossPct` → `src/farmbench/engine/crop-quality.ts:526` (inside `applyRootFrostExposure`).
- `rootCellarConditionMultiplier` → `src/farmbench/engine/crop-quality.ts:1544` (Night storability sweep, potato only).
- `harvestGradeForCrop` → `src/farmbench/engine/crop-completion-harvest.ts:1541`.
- `postharvestProduceGrade` → `src/farmbench/engine/postharvest.ts:670`.
- `ROOT_FROST_EXPOSURE` → `src/farmbench/engine/observe-alerts.ts:5607` (tool map), `:5781` (high-severity set).

## Source files cited

- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/postharvest.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/agronomy.ts` — present (Night caller / gate)
- `src/farmbench/engine/observe.ts` — present (`rootLotQuality` projection)
- `src/farmbench/engine/observe-alerts.ts` — present (notice → enabling tool map)
- `src/farmbench/tools/registry/storage.ts` — present (`store_root_crop`, `configure_root_store`, `protect_clamp`)
- `src/farmbench/engine/market-sale-paths.ts` — present (`rootStorageSettlementDock`, `NO_CONTRACT_CODE`)
- `src/farmbench/engine/timing-curves.ts` — present (`CONTRACT_SALE_STRICT_CROPS`)
- `src/farmbench/engine/events.ts` — present (event roll)
- `src/farmbench/catalog/data/events/events.json` — present (`frost`, 0.18/yr, 4 ticks)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Crop quality and rotation memory` | yes |
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/environmental-systems.md` | yes (file exists; no root-frost section) |
| `lat.md/crop-operations.md` (Quality grading — `rootFrostExposureLossPct` paragraph) | yes |

## Summary

- Anchors checked: 6; missing: 0; unexported: 0; zero-caller: 0.
- lat.md references unresolved: 0.
- Runtime probe: executed; all five stages exercised on seed `1`.
- Blocking result: storage frost loss is unreachable on the published seeds because it is gated on the
  seeded `frost` event (seeds 1, 2, 3 → 0 events in year 0).

## Post-implementation verification (2026-12-30)

Targeted verification after implementing F1–F8 (no full-suite run, no golden regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/root-cellar-frost.test.ts` | **5 pass, 0 fail** — sub-zero Night without `frost` event shrinks lot; uncontracted `sell_spot` returns `NO_CONTRACT` with zero `harnessErrors`; no double dock; root observation exposes conditions/threshold/risk; `configure_root_store` echoes ignored protection args |
| `bun test tests/unit/engine/enh-slice-05b.test.ts` | **18 pass, 0 fail** — clamp default now uses the catalog holding window (`clampHoldDays: 11` for potato) |
| `bun test tests/unit/engine/p2-environmental-observability.test.ts -t "containment, clamp"` | **1 pass** — `noticeEnablingTool('ROOT_FROST_EXPOSURE') === 'manage_storage'` |
| `bun test tests/unit/entity-readiness/equipment-beet-defoliator-lifter.test.ts` | **16 pass, 0 fail** — root-lot observation and clamp alert now name `manage_storage` |
| `bun test tests/crop-harvest-quality.test.ts tests/unit/catalog/grain-handling.test.ts` | **9 pass, 0 fail** — catalog and crop-quality paths remain valid after the sugar-beet band addition |
| `bun test tests/unit/v6-observation-schema.test.ts` | **15 pass, 0 fail** — new `rootFrostRisk` and root-lot keys keep the v6 enabling-tool/readout schema valid |
| `bunx biome check` on touched files | No new format errors on added lines; pre-existing repo warnings remain (unrelated shadow/non-null diagnostics) |
| `lat check` | New `## Root storage and frost loss` section validated; 231 pre-existing unrelated errors remain |

Pre-existing unrelated failures observed while validating, not caused by this change:
`equipment-root-storage-cellar.test.ts` `RSC-01` (`build_root_storage` export schema lacks `structureId`) and
`p2-environmental-observability.test.ts` apiary observation (`apiaryRules.daily_nectar_flow_kg`).

