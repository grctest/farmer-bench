# 04 — Slice selection

**Question:** is the visible opportunity list a fixed leading slice that never rotates, or does it change with active domains?

**Outcome:** **It rotates, but only when the new lever's static relevance beats the cutoff or wins the catalog tie-break.** The slice is a bounded 8-entry projection of a relevance-sorted list; "newly active domains rotate into view" is a probabilistic consequence, not a guarantee.

## Contract (documented)

- `lat.md/tools.md#Observations` — "A bounded `opportunities` list (up to eight, capped by `MAX_OBSERVED_OPPORTUNITIES`) is selected from `visibleProfitOpportunities` by descending relevance, with catalog order as the tie-break and one slot reserved for a persona-critical sell-side lever, so newly active domains rotate into view."
- `lat.md/enterprise-economics.md` — `get_profit_levers` publishes the full validated list rather than this truncated slice.

## Source trace (with live callers)

- `MAX_OBSERVED_OPPORTUNITIES = 8` — `src/farmbench/engine/observe.ts:197`.
- `PERSONA_CRITICAL_OPPORTUNITY_IDS` (12 sell-side levers) — `observe.ts:200-214`; `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1` — `observe.ts:216`.
- `selectObservedOpportunities` — `observe.ts:968-988`:
  - split `items` (already relevance + catalog sorted) into `critical` and `rest`;
  - `critical.slice(0, reserved)` where `reserved = min(critical.length, 1)`;
  - `rest.slice(0, 8 - reserved)`.
- Called once per observation at `observe.ts:5999`, then re-validated and defaulted with `enablingTool` at `:5999-6012`.
- The prompt carries the same list through `providers/prompt.ts:921` and can later delete it at `:864-869`.

## Observed evidence (`seed 1`)

| State | Observation slice (8) | Newly active lever in slice? |
|---|---|---|
| Day 1 baseline | `sell_cull, poultry, crop, livestock_processing, herd, health, bootstrap_herd, buy_ppe` | — |
| After `manage_bees establish` | `sell_cull, bees, poultry, crop, livestock_processing, herd, health, bootstrap_herd` | `bees` yes (rel 35) |
| After `record_ancillary_income` | `sell_cull, poultry, crop, livestock_processing, herd, health, bootstrap_herd, custom_work` | `custom_work` yes (25, final slot, by replacing 24) |
| After `buy_land` | `sell_structure, poultry, crop, livestock_processing, herd, health, bootstrap_herd, buy_ppe` | `sell_structure` yes (reserved critical slot) |
| Synthetic pivot (apiary + aquaculture + diversified + ancillary + postharvest) | `sell_power_export, bees, poultry, crop, livestock_processing, postharvest_line, herd, health` | `pond` **no**; `custom_work` **no**; `land_enterprise`/`risk` **no** |

Why the pivot fails: after reserving the critical slot, the 7 rest slots are consumed by `bees` (35), `poultry` (31), `crop` (30), `livestock_processing` (26), `postharvest_line` (25, index 12), `herd` (25, index 19) and `health` (25, index 26). `pond` (25, index 48) and `custom_work` (25, index 46) lose the catalog-order tie-break to those earlier entries; `bootstrap_herd` (25, index 32) is also pushed out.

**Count note:** this is not a fixed slice that never rotates — it changes with state — but rotation is determined by static relevance + catalog position, not by "recently activated".

## Test coverage

- `tests/unit/engine/enh-w43-observation-visibility.test.ts:130-170` asserts `firstEight(state)` contains eight hand-picked levers (value-added, processing, bootstrap, storage, perennial, forage).
- `tests/unit/agent-readiness-wave-h.test.ts:63-89` asserts adding an apiary makes `manage_bees` appear and changes the slice.
- No test covers `pond`, `custom_work`, `risk`, `land_enterprise` or a multi-domain pivot; no test asserts the slice changes over time.
- All 6 existing opportunity-lever tests pass (`test-verified`).

## Findings

- **What works:** a bounded, deterministic 8-item slice; the critical-slot reservation prevents a sell-side lever from being fully crowded out; high-relevance new domains do rotate into view; the full list remains available via `get_profit_levers`.
- **Broken:** the documented guarantee is false for newly active tail-catalog 25-relevance domains. There is no notion of "newly active" in the selector, and no per-active-domain reservation.
- **Evidence class:** `source-verified`, `runtime-probed (seed 1)`, `test-verified`.

## Fix pointers

- **F-01** in [findings-and-fixes.md](findings-and-fixes.md): reserve a slot per active domain (or add a "recently activated" boost) inside `selectObservedOpportunities`, so `pond`/`custom_work`/`risk` cannot be starved; add the missing aquaculture/diversified tests.

