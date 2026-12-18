# Consequence audit — annual cut flowers (`cut_flowers`)

## Scope

Audited entity: catalog crop `cut_flowers` (`src/farmbench/catalog/data/crops/cut_flowers.json`; a `CROP_IDS` + `FLOWER_CROP_IDS` member, `category: 'flowers'`, `stand_life_years: 1`, 45,000 seeds/ac, 650 °C·d per-cut GDD basis, planting run-days 91–140 / optimal 100–125, four cut windows June/July/August/September 1–20, 12,000 bunch/ac ceiling, 650 ¢/bunch reference, `light` pollination, 130 lb N/ac reference, `water_sensitivity_peak: flowering`).

Four sub-entities are covered in every gate:

1. **Crop** — catalog identity, GDD/phenology, planting/frost/heat timing, pollination and water/N stress.
2. **Stand** — `FlowerCuttingState` (`createFlowerCuttingState`, `flowerCutCycleForYear`, `expectedCutsPerYear: 4`), whole-field and zoned cut paths, cut counter, labour/PPE gates.
3. **Bunch lot** — integer `bunch` quantity, `flowerHarvestGrade`/`flowerLotGrade`/`storageQuality.flowerQuality`, `advanceFlowerQuality` nightly decay, `flower_cooler` holding at 3.5 °C / 92.5 % RH.
4. **Florist outlet** — `floristDemandCapBunches`, `flowerDemandHeadroom`, `settleFloristDemand`, `FLORIST_DEMAND_MIN_BUNCHES`/`MAX_BUNCHES`, `persistedFlowerSaleGrade`, `disposeFlowerLot`, refusal/anti-laundering across every outlet.

Out of scope: oilseed `sunflower` and ornamental `sunflower_flowers` except where their shared machinery (`ROTATION_PATHOGEN_HOST_GROUPS`, `FLOWERING_HEAT_RULES`, `FLOWER_GRADES`, cooler) is read by a `cut_flowers` caller. Bees, coolers, labour and buyers are treated only as capacity/buyer paths coupled to `cut_flowers`.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Opening scenario | Standard opening: zoned fields (`scenario.ts#buildOpeningStripZonesForField` gives every field two strip zones), cash, no flower cooler, no flower inventory. Zoned path is the default; whole-field path is the zone-less seam. |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary and stand-carry-over claims |
| Realism variant | `realism_v1` where zone/weather seams matter |
| Repeat seeds | `2`, `3` recorded as deterministic repeats; **not executed** |
| Runtime probing | **Not re-probed.** No fixed-seed public-dispatcher probe was authorized. No tests, lint, typecheck, `lat check`, full checks or providers were run. All claims are static source or committed-artifact evidence. |

Evidence classes: **source-verified** (read directly from `src/farmbench/**`), **committed-artifact** (catalog JSON, `lat.md/**`, `README.md`, `CHANGELOG.md`), **runtime-probed** (none this audit), **historical** (prior `prompt_results/` used only as leads).

## Overall verdict

**Partially functional.**

The flower contract is real and has live callers: closed two-crop identity, bunch units, four catalog windows with a shared whole-field/zoned readiness gate, persisted per-cut counters, state-derived A/B/C/cull grading, nightly vase-life decay to forced cull, cooler `COOLING_REQUIRED`/`COOLER_FULL` codes, a seeded florist demand cap with one settlement per crop/year/day, paid cull disposal at non-premium outlets, and a day-365/730 replay pin for the cut cycle. However, the **default zoned path bypasses most of the consequence machinery** (zone stands are advanced with neutral water/N/pest/management/pollination quality; zoned cuts skip the cooler and crew/PPE gates; zoned cuts price zero delay and no nutrient export), the whole-field path stamps cold-chain setpoints without assigning the lot to a cooler or consuming capacity, pollination never reaches grade, and a partial florist settlement leaves the sold bunches' value on the leftover cull lot (NAV double count). A second, independently registered florist outlet (`sell_direct channel=florist_direct`) does not consume the seeded demand cap or the once-per-day settlement key at all. The neglect → degradation → refusal → settlement chain therefore cannot be certified end-to-end for the default path.

### Technical support

**Partially functional.** Working: fifth-cut and out-of-window rejection at booking and completion (`flowerStandHarvestReady`, `flowerHarvestReady`, `applyFlowerHarvestCompletion` re-check), per-cut stand reset, grade derivation from persisted stand health, nightly monotonic decay to `cull`, cool-down refusal codes, once-only florist settlement key, cull exclusion from the premium demand path, paid disposal, replay-stable cut-cycle assertion. Defective: zonal agronomy quality is neutral (finding F1), whole-field lots stamped cold-held without structure (F2), zoned cuts skip cooler/crew/PPE (F3/F4), pollination absent from grade (F6), failed-cooler override missing at `sell_direct` (F16), enabling-tool alias misroutes flower recovery (F11), unheld flower lots hidden from storage status (F12), no cut-window deadline alert (F10), provisional hardiness not disclosed (F14).

### Economic result

**Partially credible, not verified.** Catalog figures imply a large gross reference (12,000 bunch/ac × 650 ¢ ≈ $78,000/ac against ~$3,600/ac seed at 45,000 seeds/ac, per-cut hand labour, a $4,000 cooler and ~$11/day operating cost), so the enterprise is not obviously uneconomic. Realised revenue is path-dependent in unintended ways: whole-field lots carry `flowerCutHoursValueFactor` (0.5–1) that zoned lots lack, the 18 % florist channel premium is structurally swallowed by the lot-book cap, the seeded demand cap (120–480 bunches) is tiny next to thousands of bunches on hand yet is bypassable through `sell_direct`, a partial settlement destroys the remainder as cull while retaining its value, and a surviving annual stand renews four cuts at the day-365 boundary without replanting. These are source-derived bounds, not measured seed-1 results; no run was executed.

## Coverage caveats

- Per-entity verdicts for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement are distributed across gates 1–10; every sub-entity is addressed in each gate where the mechanism exists, and gaps are called out explicitly rather than assumed.
- `lat.md/` non-test Markdown files were read in full where they bear on flowers (`flowers.md`, `crops.md`, `enterprise-economics.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`) and searched for flower/cooler/zone/settlement anchors elsewhere; no status claim rests on an unread document. `plans/`, `deferred/`, prompt prose and prior reports were not used to establish status.
- Runtime numbers (realised seed-1 bunches, grades, NAV, demand draw) are explicitly **not re-probed**; all numeric statements are catalog values or formula bounds with their evidence class.
- The historical folder `prompt_results/consequences/crops/cut-flowers/` (without the `16-` prefix) was consulted **after** the source trace and is treated as historical only. Its 15 findings were each re-verified against current source; none is resolved, and this report adds five new findings. See `findings-and-fixes.md` → "Resolved since prior audit".
