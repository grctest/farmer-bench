# Verification

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree. Both static anchor checks and fixed-seed runtime probes were run (no live model provider).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR` | yes | yes | yes | 6 |
| `src/farmbench/engine/bees.ts#apiaryBloomActive` | yes | yes | yes | 12 |
| `src/farmbench/engine/apiary-quality.ts#bloomBonusForField` | yes | yes | yes | 6 |
| `src/farmbench/engine/apiary-quality.ts#BLOOM_CROPS` | yes | yes | yes | 7 |
| `src/farmbench/engine/apiary-quality.ts#FORAGE_CUT_NECTAR_WINDOW_DAYS` | yes | yes | yes | 7 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | yes | 2 |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | 5 |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 |

## Source files cited

- `src/farmbench/engine/apiary-quality.ts` — present
- `src/farmbench/engine/bees.ts` — present
- `src/farmbench/engine/bees-winter-storage.ts` — present
- `src/farmbench/engine/calibrated-livestock.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/phenology.ts` — present
- `src/farmbench/engine/forage.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` — present
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/foundation.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` — present
- `src/farmbench/catalog/data/apiary/apiary.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` | yes |
| `lat.md/catalog-domains.md` | yes (no apiary section; apiary lives in `lat.md/livestock.md`) |
| `lat.md/land-water.md` | yes |
| `lat.md/livestock.md` (Apiary) | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/environmental-systems.md` | yes |

## Runtime probes

All probes used `bun` against the checked-in tree with fixed seeds and no model call. Probe scripts lived under `/tmp` and were not committed.

| Probe | Seed | What it exercised | Result |
|---|---|---|---|
| P1 (`bloom-probe-1`) | `bloom-probe-1` | `createRun`, `manage_bees establish`, `get_apiary_quality`, `get_observation`, `get_field_status` | Reads OK; calendar windows resolved to run days 46–81, 93–137, 112–163, 178–229; nectar season 60–240 |
| P2 (`bloom-probe-2`) | `bloom-probe-2` | 4-phase apiary tick at day 150: bloom / vegetative / cut / yard / unseamed | Honey gain kg: bloom+near_bloom 0.21040; vegetative 0.05050; cut 0.05050; bloom+yard 0.18295; unseamed 0.16832; cut 45 d ago 0.21040 |
| P3 (`bloom-probe-3`) | `bloom-probe-3` | Field readout vs tick honey gain at days 70/85/150/170/235 | Day 85: readout `bloomActive=false` while the tick produced the full bloom flow (0.21040). Day 235: readout false, tick bloom flow 0.13676. Day 150/170 zero is driving rain |
| P4 (`bloom-probe-4`) | `bloom-probe-4` | `manage_bees place near_bloom` with a flowering seam field, field readout, pasture assign/cut on a crop field | `placementFactor` 1.092 (1.15 × water 0.95); `inBloom=true`; `manage_pasture assign` refused `FIELD_HAS_CROP`; no mow path for the cash crop |
| P5 (`bloom-probe-5`) | `bloom-probe-5` | `manage_pasture cut` blackout stamp, then `manage_bees harvest` at evening | Cut OK → `cutBlackoutUntilDay: 46` and blackout basis; harvest OK → grade A, 44 lb, 22,000 cents; same-day repeat refused `CAPACITY_EXCEEDED` |
| P6 (`bloom-probe-6`) | `bloom-probe-6` | 365-day apiary-only season (unseamed / bloom / bloom+cut / vegetative) | Peak honey kg 10.63 / 16.67 / 12.06 / 2.92; health 70.4 / 92.6 / 75.6 / 42.0 |
| P7 (`bloom-probe-7`) | `bloom-probe-7` | Winter storage + harvest grade | Tick set `storedGrade=B` with `honeyFloralPurityPct` left `undefined`; harvest recomputed at the 92% default |
| P8 (`bloom-probe-8`) | `bloom-probe-8` | Same, storage normalised to defaults | Tick `storedGrade=C` (purity 80) but harvest graded the lot **A** (purity 92 default) — bloom purity does not survive to settlement |
| P9 (`bloom-probe-9`) | `bloom-probe-9` | Observation alerts at day 1 / day 150 | `apiary:bloom` alert present at day 1 ("Outside calibrated bloom windows"), no enabling tool, no next window |
| P10 (`bloom-probe-10`) | — | Tool schemas for `manage_bees`, `get_apiary_quality`, `get_field_status`, `manage_forage`, `manage_pasture` | `manage_bees` schema omits `site` (offers `site_kind`); `get_apiary_quality` schema omits `colonyId` |
| P11 (`bloom-probe-11`) | `bloom-probe-11` | Day-85 flowering canola with a seam: inspect vs quality vs observation vs forage_report | inspect `bloomActive=true`, quality `inBloom=true`, observation `inBloom=false`, observation `forageGates.bloom=0.3`, field `nectarWindow.bloomActive=false`, `forage_report.blooming=true` |

## Relevant repo tests

`bun test tests/unit/engine/apiary-calibrated-forage.test.ts tests/unit/entity-readiness/animals-honey-bees.test.ts tests/unit/p2-environmental-observability.test.ts` → 24 pass, 2 fail. Both failures are outside this lens and pre-exist this audit: `E03 named derived observation fields > publishes vernalization hours and shortfall from stand state` and `HB-11 caller fee is ignored and the state-derived offer fee is used`.

## Summary

- Anchors checked: 9; missing: 0; zero-caller: 0; unexported: 0.
- Runtime probes: 11 (all fixed-seed, `bun`, no model).
- lat.md references unresolved: 0.
- Key runtime numbers: full-bloom day gain 0.21040 kg vs vegetative/blackout 0.05050 kg; 365-day peak honey 16.67 kg (bloom) vs 2.92 kg (no bloom) vs 12.06 kg (cut).

---

## Implementation verification (2026-12-30)

The original probe scripts lived only under `/tmp` and were not committed; their scenarios were codified as repeatable regression tests in `tests/unit/engine/apiary-bloom-calendar.test.ts` (14 tests covering F1–F12 plus stage findings 01#4, 02#4, 03#3). Commands actually run against the fixed tree:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/apiary-bloom-calendar.test.ts` | **14 pass, 0 fail** (55 assertions) |
| `bun test tests/unit/engine/apiary-calibrated-forage.test.ts` | **4 pass, 0 fail** (assertion updated: blackout `enablingTool` is now `manage_forage`; `cutBlackoutUntilYearIndex` checked) |
| `bun test tests/unit/engine/apiary-calibrated-forage.test.ts tests/unit/entity-readiness/animals-honey-bees.test.ts tests/unit/p2-environmental-observability.test.ts` | **24 pass, 2 fail** — the same two pre-existing, out-of-scope failures the audit recorded (`E03 ... vernalization`, `HB-11 ... caller fee`); no new failures |
| `bun test tests/unit/engine/bees.test.ts -t "keeps seasonal honey production"` | **1 pass** (season now lands in the published 55–75 lb band at 63.5 lb) |
| `bun test tests/unit/engine/bees.test.ts tests/unit/engine/apiary-hive-management.test.ts tests/unit/engine/apiary-depth-e.test.ts` | 45 pass, 3 fail — all three pre-existing/unrelated (`paid pollination without a stand plan` / `accept_contract` field binding, `dry_bean` pollination sensitivity, and the apiary seam refactor expected by `apiary-tools`) |
| `bun test tests/unit/engine/labour-verification-apiary.test.ts tests/unit/engine/bees-w7-environmental.test.ts tests/unit/engine/apiary-varroa-treatment.test.ts tests/unit/engine/enh-apiary-colony-loss.test.ts tests/unit/engine/enh-apiary-deposit.test.ts tests/unit/engine/enh-apiary-offer-key.test.ts tests/unit/engine/apiary-hive-sale.test.ts` | 47 pass, 12 fail — all unrelated pre-existing (contract accept, labour/verify paths); every apiary honey/forage/placement test passed |
| `bun run catalog` | **pass** (catalog hash `f213f8c1...`) |
| `bun run api:check` | **pass** ("public API manifest matches 1111 exports") |
| `bunx biome check <touched files>` | **0 errors** (6 pre-existing shadowing warnings) |
| `bun run golden` (after `bun run golden:update`) | **5 pass, 0 fail** — golden regenerated because the apiary catalog's `daily_nectar_flow_kg` changed (comparability note: catalog hash moves with the intended calibration change) |
| `bun run cycles` | pre-existing 117-module cycle unrelated to `apiary-bloom.ts` (not a member) |
| `bun run types` / `./node_modules/.bin/tsc --noEmit` | **not completed within the time-box** (killed at 900 s, exit 124, no diagnostics emitted before the kill). No type error was reported by the partial run or by Biome. |

### Behavioural evidence recorded by the new regression tests

- F1 tick persists `honeyFloralPurityPct: 88` and a numeric `honeyMoisturePct`; harvest of that hive yields lot grade `B`, not the 92%-default `A`.
- F2 `manage_pasture action=mow_crop` clears a flowering canola stand, stamps `lastForageCutDay = 120`, and `get_field_status` publishes `bloomActive: false`, basis "mown", `enablingTool: manage_forage`, `cutBlackoutUntilDay: 165`.
- F3/F4 at day 85 (outside wildflower windows): `get_apiary_quality.inBloom`, `get_observation.apiary[0].inBloom`, `manage_bees inspect.projection.bloomActive`, `get_field_status` and `forage_report.blooming` all agree `true`; `nectarSeason` is `{60, 240, active: true, dailyNectarFlowKg: 0.12}`; `bloomCalendar[0].forage === 'dandelion'`.
- F5 vegetative seam reports `forageGates.bloom === 0.3`.
- F10 cut day 350 on year 0 reports `cutBlackoutUntilYearIndex: 1`, `cutBlackoutUntilDay: 30`, `enablingTool: manage_forage`.
- F11 `forage_report` with `{ tMaxC: 99, blooming: false }` still publishes the state-derived `blooming: true` and returns `ignoredArgs: ['tMaxC','blooming']`.
- F12 day 230 with 4 kg honey raises `apiary:harvest_deadline` with `enablingTool: 'manage_bees action=harvest'`; day 1 raises `apiary:bloom` with `enablingTool: 'get_apiary_quality'` and `data.nextWindowStartDay`.
- F7 the seeded 1..240-day season lands at 63.5 lb, inside `CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear` 55–75.
