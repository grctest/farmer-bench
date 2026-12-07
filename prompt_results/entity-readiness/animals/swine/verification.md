# Verification - swine

## Method

Source-first audit of the current tree (`plans/`/`deferred/` not read). Verified in this session:

- Catalog: swine 0-100 (0-8 sows), 30,000c/head; `HERD_CAPACITY_CAPS`/`HERD_HOUSING_CAPS` 100; `MAX_SOW_HEAD` 8.
- Facilities: `facility_swine_finisher_small` 1,000, `facility_swine_finisher_commercial` 2,400, `facility_swine_nursery_standard` 3,500, with purchase-time capacity checks.
- Ration card (four required components, silage single substitute) and the incomplete/substitute multipliers.
- `BREEDING_WINDOWS.sow = 240 d / 2.5 / 114`; `REPRODUCTION_CURVES.sow = 114 d / 160 d interval / 10 piglets`.
- `SWINE_REPORTABLE_PATHOGENS = ['asf','prrs']`; `asfSwine = { standstillMiles: 3, traceBackLockDays: 30 }`; sale-gate standstill.
- `feedHazardHealthFactor` arithmetic; treatment/withdrawal; disease advance; quarantine days.
- Growth curve 1.5/7/140 kg, 120 d, FCR 3, replacement 0.4, lifespan 900.
- Pork 75c/lb and piglet 5,000c/head; `swineCarcassGrade`; transport welfare symbol.
- Mortality baseline 0.0003, deadstock rejection, manure accounting and invariants.

## Not verified

- Runtime behaviour and profitability (no probe).
- Disposal work path (SW-F06).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited and nothing was inferred from unreadable files.
