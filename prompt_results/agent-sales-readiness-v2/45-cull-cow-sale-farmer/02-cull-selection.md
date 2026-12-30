# 02 — Cull selection

**Question.** Can the agent identify a cullable animal and read back the attributes the price depends on?

**Answer.** Only partially. The underlying state derives a cull class and price from persisted attributes, but the public reads expose neither the class nor the age that drives it, and `get_cull_quote` ignores the state class entirely.

## What works

- Cull class is state-derived, not caller-supplied: `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` reads `daysSinceBirth`, `conditionScore`, `healthPct`, `daysOpen`, `breeding.status`, `scc`, `mastitis`, `lactationDay`, `avgWeightKg` and `disease`.
  - seed-1 injected `dairy_cow` with `scc: 900` → `{ cullClass: 'dairy_cow', monthsLate: 0, reason: 'dairy cow cull derived from SCC 900000 cells/mL' }`
  - `layer` aged 520 days → `{ cullClass: 'spent_hen', monthsLate: 2 }`
- `get_herd_status` exposes the attributes the price and class depend on: `avgWeightKg`, `conditionScore`, `healthPct`, `scc`, `lactationDay`, `mastitis`, `breeding`, `daysOpen`, `standstill`, `withdrawal` (probe herd keys).
- `get_cull_quote` (`src/farmbench/tools/registry/quotes.ts`, order 74.7) is a read-only quote tool registered and available at day 1. It returns `cullClass`, `monthsLate`, `multiplier`, `priceCentsPerHead` and a `reason`/`note`.
- `manage_markets action:weight` (`src/farmbench/tools/registry/market-rhythm.ts` case `'weight'`) returns a `recommendation.limitPriceCentsPerHead` built from `cullQuoteForHerd` plus an `outlets` list that names `send_to_processing`, `cull_livestock` (with `cullClass`, `monthsLate`, `priceCentsPerHead`) and `manage_livestock action:sell`. For seed-1 H-D9 (dairy cow, condition 2) it reported `cullClass: 'dairy_cow', monthsLate: 0, priceCentsPerHead: 63609`.

## What is broken or missing

- **`get_cull_quote` ignores the state cull class (`F-03`).** `src/farmbench/tools/registry/quotes.ts` (getCullQuote → `invoke`) calls `defaultCullPriceCentsPerHead({ speciesId, avgWeightKg, priceCentsPerKg })`, then `cullPriceCurve({ cullClass: callerValue, monthsLate: callerValue })`. When `herdId` resolves a herd it never calls `cullClassForHerd(herd)` and never passes `herd.conditionScore`.
  - seed-1 probe: `get_cull_quote { herdId: 'H-D9' }` on a high-SCC dairy cow returns `cullClass: 'prime', priceCentsPerHead: 111840`, while the actual settlement used `cullClass: 'dairy_cow', multiplier: 0.6` and paid 74,368 (condition 3) / 65,072 (condition 2).
  - Even with `cullClass: 'dairy_cow'` passed, it returns 67,104 — the condition-3 value — because `conditionScore` is never forwarded from the herd.
  - Its `enablingTool` is hard-coded to `'cull_livestock'`, which is the *uncurved* outlet (see 06), not the outlet that honours the quote.
- **`daysSinceBirth` / `cullClass` are not on the wire (`F-06`).** `get_herd_status` omits `daysSinceBirth`, so the agent cannot reproduce the layer/beef age rule; and neither the herd read nor the observation publish `cullClass`.
- **`cullPriceCurve` does not know `ready` / `not_ready`.** `cullClassForHerd` returns those for broiler and feedlot; `cullPriceCurve`'s `CullClass` union does not include them and silently maps them to `'prime'` (`F-08`).
- The observation's `sales.culls` slice, which *would* deliver class and quote per herd, is pruned (`F-04`, see 01).

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **partial** — attributes readable, cull class and quote not reliable.
