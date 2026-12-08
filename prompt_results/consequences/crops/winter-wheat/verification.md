# Verification — `winter_wheat`

## Fixed evidence setup

Seed `42`; ruleset `standard`; scenario "standard diversified farm"; observability `full`;
livestock `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`.
Horizon **730** for harvest/year-boundary claims, 365 otherwise. Seed sweep and `realism_v1`
winter-survival runs: **not re-probed**. No tests, lint, typecheck, `lat check` or provider.

## Verified in source

1. `winter_wheat.json`: GDD 0/25/1650, `vernalization_included: true`, plant Aug 25–Oct 5 (opt
   Sep 1–20), harvest Jul 5–20 `year_offset: 1`, ceiling 80, 600¢/bu, 1.35M seeds/ac, 0.85 stand,
   N 90, flags `stubble_crop`, `storage_sensitive`, `straw_yielding`.
2. `phenology.ts`: 600 required chill hours (`:134`); stand seeds `vernalizationHours` (`:404-406`);
   stage is held at `vegetative` until chill satisfied (`:588-613`); chill accrues only at Night
   (`:664-670`).
3. `agronomy.ts`: Night chill delta from soil temperature (`:1996-2003`); winter-crop GDD uses
   `effectiveGddForDay` with chill and photoperiod (`:1126-1181`).
4. `crop-completion.ts`: no annual stand reset at the boundary; only perennial expiry and flower
   cycles are special (`:1773-1852`).
5. `run-config.ts`: `HARVEST_HORIZON_REQUIREMENTS.winter_wheat = 730` (`:103-116`);
   `registry-work-order-harvest.ts#harvestHorizonDaysForCrop` (`:198-203`).
6. `registry-work-order-harvest.ts`: year-offset window gate (`:326-370`).
7. `timing-curves.ts`: calibrated window 244–263 with late tiers; final planting day 290
   (`:381-389`, `:956-971`); contract-discounted set includes winter wheat (`:1041-1063`).
8. `crop-completion-harvest.ts`: straw lot from `straw_yielding` (`:1520-1557`).

## Could not verify

- Actual harvest completion in a 730-day run (no probe).
- Winterkill under `realism_v1`.
- Snapshot reload/idempotency.
- Full alert coverage.

## Queries used

Greps for `vernalization`, `VERNALIZATION_REQUIRED_CHILLING_HOURS`, `HARVEST_HORIZON_REQUIREMENTS`,
`harvestHorizonDaysForCrop`, `year_offset`, `UNHARVESTED_HISTORY_MARKERS`; reads of `phenology.ts`,
`agronomy.ts`, `crop-completion.ts`, `registry-work-order-harvest.ts`, `run-config.ts`,
`timing-curves.ts`, `winter_wheat.json`.

## Source-derived arithmetic (the key check)

- Crop year is March–February (`core/calendar.ts:31-34`).
- Jul 5 = run day 127; Jul 20 = run day 142.
- With `year_offset = 1`, harvest window = absolute run days 492–507 at `yearIndex = 1`.
- The prompt's "551–566" is therefore stale (W-06).
- After year 1 the absolute window check can never pass again (W-01).

## Enhancement pass

Re-verified in current source (read/grep only, no bun/harness/provider/lat CLI, no dispatcher probe):

- `registry-work-order-harvest.ts:260-265`, `:326-370`; `catalog/crops.ts:268-281`; `winter_wheat.json:45-58` - the year-offset window gate exists only on the whole-field path; the zoned path returns first and checks no window (W-01 scope correction).
- `field-history.ts:669-685`, `:694-698`, `:711-722`, `:750-782`; `crop-completion.ts:821-825` - unharvested markers and the uncalled planting-row helper (W-02).
- `crop-completion-harvest.ts:150-169`, `:223-238`; `field-history.ts:23-53` - history row keyed to harvest year (W-03).
- `timing-curves.ts:59-66`, `:433-450`, `:956-971`; `crop-completion.ts:826-831` - early slope unused, final planting day 290 vs catalog Oct 5 (W-04, W-05).
- `core/calendar.ts:31-34` - March-based crop year; the prompt's 551–566 is Jan-based (W-06).
- `agronomy.ts:1096-1117`, `:1165-1166`; `phenology.ts:404-406` - chill fallback modulo-365 only for stands without the persisted counter (W-07).
- `scheduler/index.ts:1055-1091`; `crop-zone-commit.ts:488-500`; `crop-zones.ts:991-1142`; `crop-completion-harvest.ts:1516-1557`; `scenario.ts:724-745` - zoned harvest bypasses whole-field settlement (NEW-01).

Could not verify: actual harvest completion in a 730-day run, `realism_v1` winterkill, snapshot
reload/idempotency (no probe authorized). Evidence classes for this pass: source-verified;
runtime-probed none; historical none.

