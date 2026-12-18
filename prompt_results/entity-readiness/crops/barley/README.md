# barley — FarmBench individual-entity readiness audit

Entity: `barley` ("Barley (spring type)"), the two-market spring small grain.
Prompt: `prompts/plan-prompt/crops-11-barley.md`.
Mode: **source-verified audit of the current working tree**; no tests, no live
model provider, no fixed-seed dispatcher probe (no operator authorization).

## Persona / evidence record

| Field | Value |
|---|---|
| Seed | `3` (fixed; deliberately not seed 1 — prior reference profit on seed 1 is not evidence for this entity) |
| Ruleset | `standard` (`createStandardSystems`; realism grid/zone truth noted where it changes a gate) |
| Opening scenario | canonical `standard` opening (365-day crop year) |
| Horizon | 365 days, four phases/day, 1,460 ticks |
| Runtime | **not re-probed** — dispatcher path, cash posting and NAV were not exercised; all claims below are static source evidence |
| Evidence classes | `source-verified` (current code read), `committed-artifact` (catalog JSON / published report), `historical` (prior audit lead only) |

The persona is an agent growing and marketing only barley: well-drained ground,
clean rotation, 90 lb/ac seed, N metered into the 9–12.5% malting protein band,
4 °C early planting, a heading fungicide window, harvest near 12.5–13% moisture,
cool clean storage, and a malting-or-feed sale by the grade actually earned.
No livestock, bees, orchard, greenhouse or processing line is in scope except
where a barley action needs a bin, dryer, buyer or hired machine.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The full loop is source-live —
  catalog resolution, 4 °C/1,100 GDD spring phenology, 80 lb N → protein,
  malting/feed grading, Fusarium/DON rejection, stubble/straw/mulch settlement,
  elevator/contract/spot outlets, Night storage rot and NAV/settlement are all
  wired. Three High defects break gate parity at the malting boundary: an
  elevator malting-premium bypass, an unenforced documented 43 °C malting
  drying ceiling, and a harvest-moisture-fixed malting grade with no
  post-drying recheck.
- **Economic viability: Not verifiable.** No fixed-seed barley lifecycle was
  executed; the 95 bu/ac × 450¢/bu catalog figure is a stale illustration and
  is not treated as realised revenue or profitability.

## Stage index (section 3)

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | fully functional | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) |
| 2 | Site and soil: best and worst ground | fully functional | [stage-02-site-and-soil.md](stage-02-site-and-soil.md) |
| 3 | Nutrition: good and bad | fully functional | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4 | Weather and climate | fully functional | [stage-04-weather-and-climate.md](stage-04-weather-and-climate.md) |
| 5 | Management practices | partially functional | [stage-05-management-practices.md](stage-05-management-practices.md) |
| 6 | Planting calendar | fully functional | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) |
| 7 | Growth and monitoring | fully functional | [stage-07-growth-and-monitoring.md](stage-07-growth-and-monitoring.md) |
| 8 | Harvest timing | fully functional | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) |
| 9 | Harvest execution and quality grading | partially functional | [stage-09-harvest-execution-and-grading.md](stage-09-harvest-execution-and-grading.md) |
| 10 | Sale economics by quality grade | partially functional | [stage-10-sale-economics.md](stage-10-sale-economics.md) |
| 11 | Storage: conditions, rot, spoilage-to-price | fully functional | [stage-11-storage.md](stage-11-storage.md) |
| 12 | Unsellable and failed output | fully functional | [stage-12-unsellable-output.md](stage-12-unsellable-output.md) |
| 13 | Profit, invariants, repeatability | not verifiable | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Finding summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 3 | BAR-H1, BAR-H2, BAR-H3 |
| Medium | 2 | BAR-M1, BAR-M2 |
| Low | 2 | BAR-L1, BAR-L2 |

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/barley.json`: id `barley`, name "Barley
  (spring type)", GDD 4/28 °C to 1,100 with no vernalization, Mar 20–Apr 25
  window / Mar 25–Apr 10 optimum, Jul 5–Aug 10 harvest, 90 lb/ac seed,
  0.85 stand fraction, 95 bu/ac ceiling, 450¢/bu feed bid, N reference 80,
  flags `stubble_crop` / `storage_sensitive` / `straw_yielding`.
- `src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS`: barley = 48 lb/bu.
- `src/farmbench/catalog/data/grain-handling.json` barley profile: 16–20%
  harvest moisture, 12.5–13% ideal, 12–13% safe storage, 48 lb/bu test
  weight, 15% severe elevator moisture, 43 °C documented drying-air ceiling
  (the ceiling is NOT enforced — see BAR-H2).
- `src/farmbench/engine/crop-quality.ts#MALTING_PROTEIN_BAND_PCT` (9–12.5%),
  `#MALTING_DON_REJECT_RISK_PCT` (50), `#maltingBarleyQuality` — grades
  `malting` only with protein in band, moisture ≤13.5%, germination ≥95%,
  cumulative quality ≥0.75 and no Fusarium/DON rejection.
- `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`:
  `9.5 + (effectiveN − 60) × 0.022`, clamped 7–16%.
