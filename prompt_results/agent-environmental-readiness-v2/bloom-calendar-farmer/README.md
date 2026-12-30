# Prompt: The bloom-calendar farmer

## Current verdict (updated 2026-12-30)

**Implemented and verified** — the bloom-calendar honey loop is live end-to-end and every gap found in the 2026-12-28 audit is now closed: bloom-derived floral purity persists to the harvest lot, a blooming cash crop can be mown via `manage_pasture action=mow_crop` to start the 45-day blackout, bloom state agrees across `get_apiary_quality` / `get_observation` / `manage_bees inspect` / `get_field_status`, and the calibrated nectar season, named bloom windows, corrected blackout dates and pre-winter harvest deadline are all published. The shipped nectar flow was raised to 0.12 kg/hive/day so a healthy seeded season reaches the published 55–75 lb surplus band. See the "Implementation status" table in [findings-and-fixes.md](findings-and-fixes.md).

The original audit evidence below is preserved unchanged.

Audit of `prompts/environmental-prompts/33-bloom-calendar-farmer.md` re-derived from the current tree on 2026-12-28.

## Original audit verdict (2026-12-28)

**Functional with caveats** — the bloom-calendar honey loop is live end-to-end and consequential on a fixed seed: `APIARY_BLOOM_CALENDAR`, `apiaryBloomActive`, `bloomBonusForField`, `FORAGE_CUT_NECTAR_WINDOW_DAYS` and the catalog nectar season all reach the daily honey-gain equation, and a mown forage field measurably collapses the flow. Three gaps remain: bloom-derived floral purity is computed but never persisted (so harvest re-grades at the 92% default), there is no way to mow a blooming cash crop (only pasture cut / forage mow stamp the blackout), and bloom state disagrees between readouts while the nectar season window and forage names are never published.

## Evidence classes

| Class | Meaning |
|---|---|
| `doc-verified` | Read in the required `lat.md` docs and/or `README.md`. |
| `source-verified` | Read in the current `src/` tree at the cited path and symbol. |
| `runtime-probed` | Observed by executing a fixed-seed probe against the current tree (`bun`, no live model provider). |
| `inferred` | Derived from code reading; not separately executed. |

## What was checked

- Docs read: `README.md`, `lat.md/crops.md`, `lat.md/catalog-domains.md`, `lat.md/land-water.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/environmental-systems.md`, `lat.md/flowers.md`.
- Source anchors verified: `calibrated-livestock.ts#APIARY_BLOOM_CALENDAR`, `bees.ts#apiaryBloomActive`, `apiary-quality.ts#bloomBonusForField`, `apiary-quality.ts#BLOOM_CROPS`, `apiary-quality.ts#FORAGE_CUT_NECTAR_WINDOW_DAYS`, `apiary-quality.ts#driftExposureForPlacement`, `phenology.ts#stageForStandGdd`, `observe.ts#buildObservation`, `observe-views.ts#fieldNectarWindow`, `tools/input-schema-fallbacks.*`.
- Runtime probes (fixed seed, no live model):
  - orientation reads for `get_apiary_quality`, `get_observation`, `get_field_status`, `manage_bees inspect`, `manage_bees forage_report`;
  - `manage_bees establish` → `place` → `harvest` tool loop;
  - `manage_pasture action=cut` blackout stamping;
  - 4-phase apiary tick comparisons (bloom vs vegetative vs blackout vs unseamed, `near_bloom` 1.15 vs `yard` 1.0);
  - full 365-day apiary-only season simulations for peak honey, health and stored grade.

## Report contents

- [verification.md](verification.md) — anchor table, probe log and commands.
- [01-orientation.md](01-orientation.md) — orientation reads and alerts.
- [02-placement.md](02-placement.md) — hive placement and the nectar baseline.
- [03-calendar-windows.md](03-calendar-windows.md) — nectar season, bloom calendar and cut window.
- [04-mowing-blackout.md](04-mowing-blackout.md) — mowing a blooming crop and the 45-day blackout.
- [05-honey-flow.md](05-honey-flow.md) — daily honey gain path.
- [06-harvest-grade.md](06-harvest-grade.md) — harvest, grade and capacity.
- [07-profit.md](07-profit.md) — fixed-seed season reward and calibration.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes.

## Status summary

| Stage | Outcome | Evidence |
|---|---|---|
| 1 Orientation | Works, but bloom state is inconsistent and the season window is unpublished | `doc-verified`, `source-verified`, `runtime-probed` |
| 2 Placement | Works: `near_bloom` × geography raises nectar | `source-verified`, `runtime-probed` |
| 3 Calendar windows | Live, but not fully published | `doc-verified`, `source-verified`, `runtime-probed` |
| 4 Mowing blackout | Live for pasture/forage, unreachable for cash crops | `source-verified`, `runtime-probed` |
| 5 Honey flow | Live and consequential | `source-verified`, `runtime-probed` |
| 6 Harvest & grade | Works; floral purity does not survive to the lot | `source-verified`, `runtime-probed` |
| 7 Profit | Rewards alignment, punishes mowing; honey-only margin thin | `runtime-probed` |
