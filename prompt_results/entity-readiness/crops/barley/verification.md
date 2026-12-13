# Barley verification

**Evidence basis:** source-only. No fixed-seed run, dispatcher probe, full test suite, check chain or live
model provider was executed (overnight batch rules). Runtime behavior is **not re-probed**.

## Commands and methods

- Read the in-scope design docs: all non-test `lat.md/*.md` (crops, crop-operations, land-water, weather,
  nutrient-herd-detail, scheduler, machinery-labor, marketing-channels, events-markets, finance, tool-catalog,
  tool-domains, tool-plumbing), plus `README.md` and `CHANGELOG.md`.
- `lat search "barley malting protein harvest moisture grade"` returned no results; per the project rules the
  audit fell back to direct source reads and `lat locate`-equivalent grep.
- Read the barley catalog row, the barley grain-handling profile, and the barley-specific source paths in
  `crop-quality.ts`, `crop-nutrients.ts`, `crop-operations.ts`, `crop-completion-harvest.ts`, `harvest.ts`,
  `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`, `market-sale-paths.ts`, `timing-curves.ts`,
  `phenology.ts`, `yield.ts`, `pests.ts`, `specialty-contracts.ts` and `observability.ts`.
- Re-derived each claim myself. The committed barley acceptance file
  `tests/unit/entity-readiness/crops-barley.test.ts` was read as a **committed-artifact** lead only; it was
  not executed and is not proof that today's source behaves identically.

## Verified (source)

- `barley` is in `CROP_IDS`, loads from `catalog/data/crops/barley.json`, and has the documented GDD,
  windows, seed rate, stand fraction, yield ceiling, price and 80 lb/ac N reference.
- `stubble_crop`, `storage_sensitive` and `straw_yielding` are real branches with settlement callers.
- FS25 seed-rate provenance is advisory and never sets the planted population.
- Barley resolves to `spring_grain` (calibrated planting, 4 C gate), `small_grain` (water stress Ky 1.0 /
  boot-anthesis 1.3, flowering heat 32 C at 4%/day) and `day_neutral` with no vernalization.
- Crusting, replant trigger (1,040,000 / 1,224,000 by day 125), hail, frost pocket, ET deficit and Fusarium
  humidity/leaf-wetness gates are wired.
- Harvest: matched `grain_header_20ft`, combine setting windows, rotor/cracked loss with a single-writer stamp,
  rock ingestion, integer bushels, 48 lb/bu, 15% severe gate, persisted grade/protein/germination/DON.
- Sales: `settledLotPriceCents` is shared by spot, specialty, direct, elevator, lease and livestock-product
  outlets; feed pays a 12% haircut versus malting 0; barley moisture docks apply; uncontracted barley takes
  the 0.8 fallback; DON/Fusarium cannot pay the malting price.
- Storage: wet clock, nightly shrink, bin spoilage, mixing, heating, DON/mycotoxin, bin-prep multipliers,
  grade aging and capacity all persist on the lot and are read by settlement.
- Invariants: harvest summary and lot state are asserted by `assertStateInvariants`.

## Findings (see findings-and-fixes.md)

BAR-01 High; BAR-02, BAR-03, BAR-04, BAR-05 Medium; BAR-06, BAR-07, BAR-08, BAR-09 Low.

## Not verified / open risks

- No runtime probe of any dispatcher path, so "reachable", "executed" and "settled" are source-traced only.
- No fixed-seed 365-day run, so profitability, second-season durability and terminal-state behavior are not
  demonstrated. The malting premium's practical reachability is the main economic open question.
- The storage/drying/mycotoxin chain is source-live but not runtime-probed.
- Crop profitability is not inferred from the scripted reference or from one seed; technical support and
  economic viability are reported separately.
