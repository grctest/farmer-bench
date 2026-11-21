# Perennial orchard / vineyard farmer — agentic readiness audit (v2 re-analysis)

## Scope

This folder audits one deliberately narrow FarmBench strategy: an AI agent establishing and running a **perennial block** (apple, grape, peach, or cherry) through a full 365-day season using only the public tool surface. It asks whether that tech tree is **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result), and whether a fixed-seed orchard year can return positive cash or NAV. It is a boundary test: the docs say a block whose payback exceeds the 365-day scored horizon is flagged by the status tool, so the question is whether the loop functions *within* one season or is a structural dead end.

This is a **genuine re-analysis** of the current code, not a copy of `agent-readiness/perennial-orchard-vineyard-farmer/`. Every v1 finding was re-derived against the current source and current fixed-seed (`1`) dispatcher probes. The v1 audits predate seven passes of fixes documented in `agent-readiness/implementation-status.md` and `CHANGELOG.md`.

Farmer home life and post-death succession are out of scope. Annual agronomy, livestock, bees and marketing depth are examined only where a perennial block touches them (NAV, catalog, work orders, harvest/sale seams). The over-horizon payback is treated as **a finding**, not as a reason to change the scoring horizon.

## Method

- Grounded in all non-test `lat.md/*.md` design docs plus root `README.md`, with special attention to `lat.md/crops#Orchard and perennial husbandry`, `lat.md/crop-operations#Valuation and moisture`, `lat.md/scoring#NAV and outcomes`, `lat.md/tool-catalog#Crop and animal expansion`, `lat.md/season-workflows`, `lat.md/land-water`, `lat.md/enterprise-economics`, `lat.md/agent-readiness`, and `lat.md/README`-level candidacy notes.
- Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` for the stated current state, then **verified** each claim against source (no blind trust).
- Ran fixed-seed (`1`) dispatcher probes via `createRun` → `createSession` → `invokeTool`, advancing the clock with the public `end_day` tool. No live model provider was used. Probes covered: orientation; day-1 establishment attempts for all four profiles; credit-funded establishment with before/after NAV; windowed prune/thin and out-of-window rejection; juvenile harvest; a clean full 365-day season with a ledger-funded block; an engine-aged bearing block for the harvest/sale/exit path; and no-block vs credit-block profitability.
- Cite `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`. All cited line numbers were checked against current files.

## Bottom line (fresh)

The perennial tech tree is now a **real, internally consistent engine seam**, not the v1 "structural dead end of dead code." Wave B fixes are verified: an established block is carried as a **NAV-bearing structure** (establishment is NAV-neutral), `harvest_perennial_block` mints a graded, value-bearing fruit lot, `record_block_yield` is an exposed tool, and `remove_perennial_block` returns an age-based salvage payment. v1's "capital destroyed / no harvest / dead yield hook / no exit" findings are all **FIXED**.

It is still **not a playable, profitable one-season persona** — now for two compounding, code-verified reasons:

1. **Bearing age exceeds the horizon (still-open).** All four profiles bear at 3–5 years, but a 365-day season keeps `clock.yearIndex === 0` for every scored day. `harvestBlock` rejects any block younger than `bearingAgeYears` with `NOT_BEARING`. Probe: at the end of a full 365-day season an apple block still reports `yearsToBearing: 2`, `paybackBeyondHorizon: true`, and `harvest_perennial_block → NOT_BEARING`. The harvest→lot→sale loop is unreachable within the scored year. The status flag correctly says the payback exceeds the horizon.
2. **The minted fruit lot has no working sale path (NEW).** `harvestBlock` advertises `saleRedirect: ['sell_spot']`, but `sell_spot` returns `INVALID_SALE: no current spot quote is available` for `apple`/`grape`/`peach`/`cherry` — there is no market quote and no catalog base price for those product ids. `sell_product` redirects back to the broken crop-sale tools, and `sell_direct` needs a catalog channel whose `crop_ids` includes fruit (none do). So even an aged, bearing block cannot convert its lot to cash. The "saleable fruit lot" fix is incomplete at the settlement step.

Further still-open gaps: all four profiles are unaffordable from the 10,000,000¢ opening (probe: every profile `INSUFFICIENT_FUNDS` on day 1); the payback flag is bearing-age-only, not cost-vs-realizable; profiles, windows, costs and bearing ages are not disclosed before capital is committed; `get_crop_guide` has no orchard content; the quality factor is capped at 1 (never a premium) and `trainingSystem` is cosmetic; a block field can still be planted to an annual crop; prune/thin on a field with no block return the misleading `UNKNOWN_FIELD`.

Fresh fixed-seed (`1`) profitability: no-block control = **−5,418,655¢** (terminal NAV 22,067,345¢, profit matches the ~$54k/yr reference loss); credit-funded apple block = **−18,900,843¢** (establishing and carrying the block is ~13.5M¢ worse than doing nothing). Neither is profitable; the block never bears within the horizon.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| B-01 | Critical | FIXED | Blocks now contribute to NAV as structures; establishment is NAV-neutral (was −full cost). |
| B-02 | Critical | FIXED (partial) | `harvest_perennial_block` mints a graded, value-bearing fruit lot and records yield. |
| B-03 | High | FIXED | `record_block_yield` exposed as a callable tool (was dead code / `UNKNOWN_TOOL`). |
| B-04 | High | FIXED | `remove_perennial_block` with age-based salvage is callable (was no exit at all). |
| B-05 | Medium | FIXED (partial) | Perennial lever in `get_profit_levers` and care alerts in observation (was silent). |
| S-01 | Critical | still-open | Years-to-bearing (3–5) exceeds the 365-day horizon; harvest always `NOT_BEARING` in-season. |
| N-01 | Critical | still-open (NEW) | Minted fruit lot cannot be sold: no quote/catalog price, no channel accepts fruit. |
| S-02 | High | still-open | All four profiles unaffordable at opening; no profitable block season. |
| S-03 | High | still-open | No pre-commitment profile/window/cost disclosure; payback flag is post-hoc and bearing-age-only. |
| S-04 | Medium | still-open | Quality factor capped at 1 (never premium); `trainingSystem` has no mechanic. |
| S-05 | Medium | still-open | A block field can still be planted to an annual crop (no `BLOCK_FIELD_OCCUPIED` gate). |
| S-06 | Medium | still-open | Care windows and lateness absent from alerts/failure data; missed care has no in-season penalty. |
| N-02 | Medium | still-open (NEW) | `removeBlock` is NAV-destructive: removes full-value structure, credits only 25–50% salvage cash. |
| N-03 | Low | still-open (NEW) | Fallback schema omits `yieldScore`; `record_block_yield` cannot be driven via a native schema. |
| S-07 | Low | still-open | Prune/thin on a field with no block return `UNKNOWN_FIELD`, not `NO_PERENNIAL_BLOCK`. |
| S-08 | Info | n-a | Care windows, once-per-year bounds, cash checks and over-horizon flag work as documented. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — `get_perennial_status`, `get_field_status`, `get_crop_guide`; pre-commitment visibility of bearing year, payback, care windows.
- [stage-2-establishment.md](stage-2-establishment.md) — `establish_perennial_block`, profile/training system, capital posting, NAV effect, annual-crop separation.
- [stage-3-annual-care.md](stage-3-annual-care.md) — `prune_perennial_block`, `thin_perennial_fruit`; windows, once-per-year bounds, missed-window behavior, alerts.
- [stage-4-yield-path.md](stage-4-yield-path.md) — `record_block_yield`, `perennialBlockFactor`, juvenile age, crop load, biennial bearing, quality effect.
- [stage-5-monetization.md](stage-5-monetization.md) — harvest→lot→sale→NAV path; is the fruit lot actually sellable inside 365 days?
- [stage-6-exit.md](stage-6-exit.md) — `remove_perennial_block`, salvage, and capital recoverability before the horizon.
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed 365-day result, payback-flag correctness, dead-end analysis.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, per-v1-finding current status, and exact file/symbol fixes.

## Severity legend

- **Critical** — makes any profitable one-season orchard impossible, or terminates the run; the persona cannot succeed as scoped.
- **High** — major capability or economic gap; a reachable trap or an irreversible, poorly-disclosed decision.
- **Medium** — a real but bounded gap in the mechanic or its discoverability; workable with effort or source knowledge.
- **Low** — hygiene, schema, or error-code polish; cosmetic for loop function.
- **Info / n-a** — verified working; no fix needed for this scenario.
