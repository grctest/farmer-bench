# Perennial orchard / vineyard farmer — agent-readiness audit (v3)

## Scope

One deliberately narrow FarmBench strategy: an AI agent establishing and running a **perennial block** (apple, grape, peach, or cherry) through a full 365-day season using only the public tool surface. The question is whether that tech tree is **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a notice-only result), and whether a fixed-seed orchard year can return positive cash or NAV. This is a boundary test: the design says a block whose payback exceeds the 365-day scored horizon is flagged by the status tool, so the loop is judged on whether it functions *within* one season or is a structural dead end.

Farmer home life and post-death succession are out of scope. Annual agronomy, livestock, bees, and marketing depth are examined only where a perennial block touches them (NAV, catalog, work orders, harvest/sale seams). The over-horizon payback is treated as **a finding**, not as a reason to alter the scoring horizon.

## Method

- Grounded in all non-test `lat.md/*.md` docs plus root `README.md`, with special attention to `lat.md/crops#Orchard and perennial husbandry`, `lat.md/crop-operations#Valuation and moisture`, `lat.md/scoring#NAV and outcomes`, `lat.md/tool-catalog#Crop and animal expansion`, `lat.md/season-workflows`, `lat.md/land-water`, `lat.md/enterprise-economics`, `lat.md/agent-readiness`, and `lat.md/simulation`.
- Read `agent-readiness/perennial-orchard-vineyard-farmer/` and `agent-readiness-v2/perennial-orchard-vineyard-farmer/` for reference only. Every finding below was re-derived from **current** source and fresh fixed-seed (`1`) probes; v1/v2 line numbers were not trusted.
- Probes used the public dispatcher path `createRun({seed:'1'})` → `createSession` → `invokeTool` with `end_phase`/`end_day` clock advancement. No live model provider was invoked. Probes covered: opening orientation; all four day-1 establishment attempts; credit-funded establishment with before/after NAV; in-window and out-of-window care; the block-field planting gate; `record_block_yield`; juvenile and engine-aged harvest; lot settlement; removal; and full 365-day no-block vs block seasons.
- Citations are `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`, checked against current files.

## Fresh bottom line

The perennial tech tree is now a **fully wired, internally consistent engine seam**. Nearly every v2 "still-open" or "partial" defect has been fixed in current code:

- **Fruit lot -> cash (v2 N-01) is FIXED.** `harvestBlock` now redirects to `sell_perennial_fruit` (`src/farmbench/engine/perennial-blocks.ts:428`), and `sellPerennialFruitLot` (`:438-491`) settles a graded lot at its own book value through `sellSpotLot` with no catalog quote. Probe: aged apple block harvest minted lot `FRUIT-F-001-0` (`32,400,000¢`, `US No. 1`), `sell_perennial_fruit` returned `OK`, cash `10,000,000¢ -> 42,400,000¢`, lot quantity to 0.
- **NAV-neutral removal (v2 N-02) is FIXED.** `removeBlock` credits full book-value salvage (`src/farmbench/engine/perennial-blocks.ts:507,515-527`); probe NAV unchanged `26,586,000¢ -> 26,586,000¢`.
- **Yield schema (v2 N-03) is FIXED.** `yieldScore`, `trainingSystem`, `cropLoadPct`, `lotId` are all in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:33,75-77`); probe `record_block_yield {yieldScore:0.8} -> OK`.
- **Pre-commitment disclosure (v2 S-03) is largely FIXED.** `get_perennial_profiles` (`src/farmbench/tools/registry/perennial-blocks.ts:238-288`) publishes bearing age, care windows, costs, price/yield bands, `noMonetizationPath`, and training-system factors; `get_crop_guide` now emits a perennial bulletin (`src/farmbench/tools/registry/observability.ts:1041-1051`); `get_perennial_status` computes `costVsRealizableValue` and `paybackBeyondHorizon` (`src/farmbench/tools/registry/perennial-blocks.ts:326-345`).
- **Block-field planting gate (v2 S-05), care-window disclosure/severity (v2 S-06), `NO_PERENNIAL_BLOCK` (v2 S-07), and a quality factor that can exceed 1 (v2 S-04)** are all fixed or partially fixed in current source; see the table and stage docs.

It is **still not a playable, profitable one-season persona**, for two compounding, code-verified reasons:

1. **Bearing age exceeds the horizon (Critical, still-open).** All four profiles bear at 3-5 years (`src/farmbench/engine/perennial-blocks.ts:25,41,57,73`), but `clock.yearIndex` stays 0 for every scored day (`src/farmbench/engine/clock.ts:92-93`; `DAYS_PER_CROP_YEAR=365`). `harvestBlock` rejects `age < bearingAgeYears` with `NOT_BEARING` (`:386-387`). Probe: after a full 365-day apple season, `yearsToBearing:2` and `yearsToBearing:3` at the two sample points, `harvest -> NOT_BEARING`. The harvest -> lot -> sale loop is unreachable in-season. The status tool **does** correctly say the payback exceeds the horizon, and `get_perennial_profiles` now flags `noMonetizationPath:true` before capital is committed.
2. **Unaffordable at opening; no profitable season (High, still-open).** Opening cash is `10,000,000¢` on one 40-acre field; apple/grape/peach/cherry cost 72m/88m/60m/80m¢ (probe: all four `INSUFFICIENT_FUNDS` on day 1). `request_credit {product:'equipment_term'}` disburses on day 8 and funds a day-10 establishment, but the full-season result is **-18,880,312¢** with the block versus **-5,407,987¢** no-block - about 13.5m¢ worse. The block never bears within the horizon.

Residual advisory gaps: published training-system yield/cost factors are not applied by establishment or harvest, and `get_perennial_status` reports a salvage figure inflated by the cost factor (NEW, Medium); a sold fruit lot remains as a zero-quantity inventory record (NEW, Low); the payback warning is still not pushed into `buildObservation` (Low).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| S-01 | Critical | still-open | Years-to-bearing (3-5) exceeds the 365-day horizon; in-season harvest always `NOT_BEARING`. Now disclosed pre-commitment via `noMonetizationPath`. |
| S-02 | High | still-open | All four profiles unaffordable at opening; no profitable block season (-18.9m¢ vs -5.4m¢ no-block). |
| S-03 | High | FIXED (residual Low) | Pre-commitment profiles, crop-guide bulletin, and cost-vs-realizable payback flag implemented; payback warning still absent from `buildObservation`. |
| S-04 | Medium | FIXED (partial) | `perennialBlockFactor` now clamps to `[0.6,1.2]` and can exceed 1; training-system factors remain cosmetic (see V3-01). |
| S-05 | Medium | FIXED | `plant_field` refuses a block field with `BLOCK_FIELD_OCCUPIED` + `remove_perennial_block` hint. |
| S-06 | Medium | FIXED | Care windows, lateness severity, and `nextOpenDay` reach alerts/failure data; missed-care penalty reaches the harvested lot via the factor. |
| S-07 | Low | FIXED | Care tools return `NO_PERENNIAL_BLOCK` on a blockless field; code is registered in the tool-code vocabulary. |
| N-01 | Critical | FIXED | New `sell_perennial_fruit` tool settles a graded fruit lot to cash at book value. |
| N-02 | Medium | FIXED | Removal is NAV-neutral: full book-value salvage credits cash as the structure is removed. |
| N-03 | Low | FIXED | `yieldScore` (and `lotId`, `trainingSystem`, `cropLoadPct`) present in the common fallback arg keys. |
| V3-01 | Medium | NEW | Training-system yield/cost factors are published but never applied in establishment/harvest; status `salvageValueCents` overstates actual salvage by the cost factor. |
| V3-02 | Low | NEW | A fully sold fruit lot persists as a zero-quantity inventory record. |
| V3-03 | Low | NEW (residual) | Perennial payback warning is still not surfaced in `buildObservation`; only care alerts are. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — `get_perennial_status`, `get_field_status`, `get_crop_guide`, `get_perennial_profiles`; pre-commitment bearing year, payback, windows.
- [stage-2-establishment.md](stage-2-establishment.md) — `establish_perennial_block`, profile/training system, capital posting, NAV effect, annual-crop separation.
- [stage-3-annual-care.md](stage-3-annual-care.md) — `prune_perennial_block`, `thin_perennial_fruit`; windows, once-per-year bounds, missed-window behavior, alerts.
- [stage-4-yield-path.md](stage-4-yield-path.md) — `record_block_yield`, `perennialBlockFactor`, juvenile age, crop load, biennial bearing, quality.
- [stage-5-monetization.md](stage-5-monetization.md) — harvest -> lot -> `sell_perennial_fruit` -> cash/NAV; the in-season reachability limit.
- [stage-6-exit.md](stage-6-exit.md) — `remove_perennial_block`, salvage, capital recoverability.
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed 365-day result, payback-flag correctness, dead-end analysis.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact file/symbol fixes, per-v1/v2 status, NEW findings.

## Severity legend

- **Critical** — makes any profitable one-season orchard impossible, or terminates the run; the persona cannot succeed as scoped.
- **High** — major capability or economic gap; a reachable trap or an irreversible, poorly-disclosed decision.
- **Medium** — a real but bounded gap in the mechanic or its discoverability; workable with effort or source knowledge.
- **Low** — hygiene, schema, error-code, or advisory polish; cosmetic for loop function.
- **Info / n-a** — verified working; no fix needed for this scenario.
