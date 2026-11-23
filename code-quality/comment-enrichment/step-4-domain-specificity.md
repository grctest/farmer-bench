# Step 4 — Domain specificity

**Goal:** for physics, money, units, and rule constants, make the Sync line
carry the unit and the calibrated/provisional status so a reader cannot misuse
the value. This is where a restatement is most dangerous: a comment like "Shared
forage max bloom temp c constant ..." hides that `38` is degrees Celsius, part
of a calibrated band, and must stay consistent with its sibling thresholds.

## Verified domain facts that a Sync line must carry

| Symbol | Value (source) | Unit / status that the comment must state |
|---|---|---|
| `Money` | branded `number` (`core/money.ts:6`) | integer **cents**, safe-integer bounded, half-even rounding on ratios (`money.ts:9-10,14-19,32-55`) |
| `BUSHEL_WEIGHT_POUNDS` | `{corn:56, sorghum:56, soybeans:60, wheat:60, oats:32, barley:48, canola:50}` (`core/units.ts:28-36`) | **pounds per bushel**, standard published test weights; keys align to `BushelCrop` and bushel-priced crop ids (already in its comment) |
| `GDD_FAHRENHEIT_PER_CELSIUS_DAY` | `1.8` (`core/units.ts:167`) | dimensionless scale factor between Celsius-days and Fahrenheit-days; **never add/subtract 32** (`lat.md/core-primitives#Units`) |
| `DAYS_PER_CROP_YEAR` | `365` (`core/calendar.ts:4`) | days; no leap day; must equal the clock horizon and feed `TICKS_PER_CROP_YEAR` |
| `TICKS_PER_CROP_YEAR` | `365 × 4 = 1460` (`core/calendar.ts:8`) | phase-end ticks; four phases owned by the clock, not by calendar |
| `CANONICAL_SYSTEM_ORDER` | 16 names (`engine/tick.ts:18-35`) | fixed **execution/ledger order**; two reporting-only passes (`scoring`, `observation`); `clock` advanced directly |
| night subsystem order | ~30 night calls across ten `finance/` modules plus consultation/manure/market-rhythm/strip-trials (`engine/finance-system.ts:13-56,98-133`) | **ledger-posting order = hash order**; day 365 swaps patronage/tax-audit order (`:98-116`); reordering needs a golden-hash review |
| `STANDARD_SPATIAL` / `REALISM_SPATIAL` | `cellM 10, zones/grid off` / `cellM 1, on` (`engine/run-config.ts:46-58`) | metres; legacy-identical vs full-fidelity; never mix rulesets on one leaderboard |
| `FORAGE_MAX_BLOOM_TEMP_C` / `FORAGE_OPTIMAL_MAX_TEMP_C` | `38` / `32` (`engine/apiary-quality.ts:25-28`) | degrees **Celsius**, calibrated band; sibling `FORAGE_MIN_BLOOM_TEMP_C = 12` is already labelled "Calibrated ... (C)" at `:23` |
| `HONEY_EXTRACTION_KG_PER_WORKER_DAY` | `200` (`engine/apiary-quality.ts:11-12`) | kilograms per worker-day, **calibrated** (already labelled) |
| `PROVISIONAL_HARVEST_COST_RATE` / `PROVISIONAL_GROWING_CROP_HAIRCUT` | `0.2` / `0.85` (`engine/crop-valuation.ts:5-10`) | unitless **fractions of gross**; explicitly **provisional** (name only today; comment must say so) |
| `PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU` | `8` (`engine/elevator.ts:18-19`) | **cents per bushel**, provisional; neighbour `ELEVATOR_UNLOADING_RATE_BU_PER_HOUR = 500` is described as provisional with its derivation (`:29-30`) |
| `ERROR_CODES` | 39 stable strings (`core/errors.ts:14-54`) | protocol codes, not messages; `ERROR_MESSAGES` must have one entry per code (`Record<ErrorCode,string>`, `:60`) |
| `CANONICAL_TOOL_ERROR_CODES` | 10 canonical strings (`tools/tool-codes.ts:23-34`) | the branch-on set; legacy `UNKNOWN_*` codes map through `LEGACY_TOOL_CODE_ALIASES` (`:53-62`); inventory test enforces registration (`tests/unit/tools/boundary.test.ts:212-230`) |

## In-file inconsistency is the strongest evidence

Three files place an enriched comment and a boilerplate comment side by side:

- `engine/apiary-quality.ts:23-28` — "Calibrated bloom foraging temperature
  band (C)." sits immediately above two "Shared ... constant used across apiary
  quality calculations" lines for the very same temperature band.
- `engine/elevator.ts:21-38` — "Published truck + trailer payload from (25 short
  tons)." and "Provisional receiving rate implied by a 5,000 bu/day elevator and
  10 h day." surround "Shared pounds per short ton constant ..." and "Shared
  elevator operating hours per day constant ...".
- `catalog/schemas.ts:61-70` — the PROPOSED worked example for `CropId`
  ("joins catalog JSON, CROP_IDS order, and tool args") is followed by
  "TypeBox schema validating the crop id section of the catalog." for
  `CropIdSchema`.

A reader cannot tell from these whether the unlabelled constants are calibrated
or provisional. The enriched siblings prove the project already knows the
answer; the boilerplate just fails to transmit it.

## Rule for the proposed Sync lines

Every proposed money/physics/rule constant comment in
[findings-and-fixes.md](findings-and-fixes.md) follows this pattern:

```text
Purpose: <who reads it and which decision it supports>.
Owner: <module/domain that owns the definition and invariants>.
Sync: <unit + calibrated/provisional status + authority/list/range that must
stay consistent when the value or a neighbour changes>.
```

Concretely, the Sync line must name at least one of: the sibling constant or
table it must match (`BUSHEL_WEIGHT_POUNDS` ↔ `BushelCrop` ↔ crop ids;
`FORAGE_MAX_BLOOM_TEMP_C` ↔ `FORAGE_MIN_BLOOM_TEMP_C` ↔
`FORAGE_OPTIMAL_MAX_TEMP_C`), the authority that owns the value (clock for
phases, catalog JSON for crop ids, CLI flag for rulesets), or the hash/ledger
consequence of changing it (system order, night order, error code set).

## Guardrails respected

No calibrated catalog value, bushel weight, GDD scale, golden hash, or code
string is changed — only the prose around them. No new numeric claim is
invented: every value and status above was read from source or from
`lat.md/core-primitives.md`.
