# Consequence audit — corn (early hybrid), `corn_early`

Audit of what follows neglected, delayed, mistimed, unharvested or mis-stored
`corn_early`, per `prompts/consequences/crops/02-corn-early.md`. Source-first:
every claim below was read in the current tree under `src/farmbench/**` or in a
committed artifact (`lat.md/**`, root `README.md`, `CHANGELOG.md`, shipped JSON).
Prior reports in this folder are **historical** only and were re-verified, not
trusted.

## Run identity

| Dimension | Value |
|---|---|
| Seed | `1` (repeat identities `2`, `3` recorded but not executed) |
| Ruleset | `standard` |
| Observability / detail | `full`; livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary and next-season claims |
| Frost microclimate mode | `realism_v1` where frost-pocket claims are made |
| Runtime | **not re-probed** — no probe was authorized for this run |

Opening state: `src/farmbench/engine/scenario.ts#buildStartingState` builds one
40-acre leased field (`F-001`) with two opening zones and a grid reference
(`buildOpeningStripZonesForField`), no opening crop stand, no opening
`corn_early` seed lot, and a corn market price seeded from `corn.json`
(`marketBasePrices` explicitly excludes `corn_early` because it shares the
`corn` market key). Opening NAV is the deterministic `computeNav` of that
state; it was **not** re-derived to a number here because runtime is not
re-probed. Evidence class for this baseline: **source-verified** (scenario
construction) plus **committed-artifact** (catalog JSON).

## Evidence classes used

- **source-verified** — read directly in `src/farmbench/**` current source.
- **committed-artifact** — `lat.md/**`, root `README.md`, `CHANGELOG.md`, or a
  shipped catalog JSON row; no runtime execution.
- **runtime-probed** — **none**. No fixed-seed dispatcher probe was authorized
  or run; no tests, lint, typecheck, `lat check` or providers were run.
- **historical** — a prior `prompt_results/` report, used only as a lead.

## Per-crop coverage matrix

| Crop / current id | Identity and catalog flags | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|---|
| `corn_early` | GDD 10/30/1250, no vernalization; plant Apr 10–May 25 (opt Apr 15–May 5), harvest Sep 5–Oct 15; 195 bu/ac ceiling, 460¢/bu; 33,500 seeds/ac; 0.955 stand; flags `row_crop`,`stubble_crop`,`storage_sensitive`; 150 lb/ac N reference; 95RM SKU: 55% disease rating, −4% seed premium, −8-day maturity offset | **Partial** — stand, GDD and infection pressure persist; frost kill uses the shared gate but with a 2 °C hardiness | **Partial** — shatter, storage shrink, disease and wet-bin losses are live; calibrated drydown, final-planting void and corn disease settlement are skipped on the zoned path | **Partial** — shared sprayer resistance, bin mates, buyer standing and rotation history; no neighbour pathogen spread | **Partial** — stand, seedbank, lots and debt persist; unharvested hybrid leaves no marker | **Partial** — frost, infection, shatter, silo-heating and wet-limit alerts exist; no harvest-window or hybrid replant alert | **Partial** — replant, spray, dry/aerate, isolate, dispose are reachable and charged; replant economics only on the whole-field path | **Partial** — grade/moisture/mycotoxin/IP gates are shared at sale; zoned lots lose identity and disease evidence | **Partial** — ledger postings are idempotent; zoned harvest skips harvest summaries and specialty stamps |
| `corn` (comparison) | GDD 1425, 220 bu/ac ceiling, harvest Sep 20–Nov 10 | Not audited as a subject | Not audited as a subject | Alias source | Alias source | Alias source | Alias source | Alias source | Alias source |
| `soybean` (rotation partner) | Legume rotation partner | Not audited as a subject | Not audited as a subject | Legume-credit boundary; rotation history | Rotation history | n/a | n/a | n/a | n/a |

No row is marked complete: every cell above carries an explicit verdict or an
out-of-scope statement.

## Overall verdict

**Partially functional.** The hybrid exists end to end: its catalog identity,
GDD target, 195 bu/ac ceiling, shared `corn` market price, planting/harvest work
orders, storage shrink, mycotoxin gate, sale outlets and NAV buckets are all
live. But its defining trade-off is not faithfully supported on the default
(zoned) path: the calibrated early window, final-planting void, unharvested
carry-over, corn disease settlement, continuous-corn penalty and run seed are
bypassed by the zoned commit path, and the frost-hardiness table makes the
"early" hybrid *more* frost-tender than full-season corn. The frost escape is
therefore only partially simulated.

## Technical-support result

**Partially functional.** Reachability is good (plant, spray, harvest, store,
haul, sell, dry, replant all have public tools), and most shared engine
consequences (GDD, kill gates, pest pressure, storage shrink, mycotoxin,
elevator settlement, ledger, NAV) execute for `corn_early`. The gaps are
path-parity gaps in `crop-zone-commit.ts`/`crop-zones.ts` (the default path on
every opening field) plus the hardiness-table omission, and two missing table
rows (`REPLANT_TRIGGERS`, `UNHARVESTED_HISTORY_MARKERS`).

## Economic result

**Partially functional.** The hybrid's economics are priced: 195 bu/ac ceiling
(vs 220), 460¢/bu shared corn quote, 33,500 seeds/ac, the `−4%` seed premium
paid through `order_input`, 55% disease resistance, and storage-sensitive
spoilage. Under the same weather its 1,250 GDD (1,150 with the 95RM SKU)
reaches stage boundaries earlier than 1,425 GDD corn, which is the real escape
mechanism. However the earlier maturity is not reliably monetized: the zoned
harvest moisture collapses to the catalog typical when the run seed is not
threaded, the calibrated planting curve is bypassed, and a frost at `−1 °C`
kills the hybrid while full-season corn survives at a 0.545 graded factor.
The `−8-day` claim is a SKU `maturity_offset_days` artifact, not a distinct
mechanism.

## Coverage caveats

- No runtime probe, test or provider call was made; every behavioural verdict is
  source-derived and could differ at runtime.
- Numeric opening NAV and exact seeded weather are not re-derived.
- The 55% disease rating, `−4%` premium and `−8-day` offset are catalog/SKU
  metadata (`varieties.json`, `engine/varieties.ts`), not engine constants; their
  reach at each call site is stated in `findings-and-fixes.md`.
- Only direct alias/comparison crops were inspected; shared machinery, bins,
  buyers and weather are treated as coupling paths, not audited subjects.
- The run identity requested `ruleset standard`; current
  `src/farmbench/engine/run-config.ts#resolveRunConfig` stamps
  `rulesetId: 'realism_v1'` and `SPATIAL_DEFAULTS` enables zones and the grid,
  and `buildStartingState` attaches two zones to the opening field. The zoned
  commit path is therefore the live path for the only opening field, which is
  why zoned/whole-field parity carries so much weight above.
