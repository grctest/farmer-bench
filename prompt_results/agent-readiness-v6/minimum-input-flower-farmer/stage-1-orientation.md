# Stage 1 — Orientation (can the agent see the cheap path before buying?)

**Verdict: Fully functional** (with a documentation/guidance caveat, MI-14). Evidence class throughout: **source-verified** against current `src/farmbench` and the focused `lat.md/` docs read in this audit. Seed/ruleset/opening scenario/active domains: N/A (no run). Horizon: 365 days / 4 phases / 1,460 ticks (design constant). Runtime behavior **not re-probed**.

## Public tools and exact surface

| Tool / action | Phase | Domain | Registration (one entry) | Availability predicate | Evidence |
|---|---|---|---|---|---|
| `get_input_market` | `*` | `markets` | `src/farmbench/tools/registry/markets.ts:2023` (`marketsToolEntries`, order 74) | none beyond phase `*`; `availableToolsForState` admits all phase-`*` reads | source-verified |
| `get_field_status` | `*` | `observe` | `src/farmbench/tools/registry/observability.ts:498` (order 1.5) | none; 25-row cursor paging | source-verified |
| `get_profit_levers` | `*` | `finance` | `src/farmbench/tools/registry/profit-levers.ts:21` (order 151.5, `readOnly: true`) | none | source-verified |
| `get_observation` | `*` | `observe` | `src/farmbench/tools/registry/observe.ts:316` (order 0) | none | source-verified |

`TOOL_REGISTRY` (`registry.ts:844`) spreads exactly one entry per name; `providerVisibleTools()` (`:968`) and `exportToolSchemas()` (`:1157`) expose them; `availableToolsForState` (`:1054`) filters by phase/domain only. No duplicate or shadow registration found for these four names (source-verified).

## Evidence matrix

| Question | Public read | Engine truth consumed | Persisted state / invariant | Observability / next tool | Result |
|---|---|---|---|---|---|
| Cheapest eligible seed lots visible without buying? | `get_input_market` → `data.products[]` from `inputMarketQuote` (`market-input-quote.ts#inputMarketQuote`) | catalog `products/seed.json`: `seed-cut_flowers` 8c/seed, `seed-sunflower_flowers` 12c/seed vs plugs 45c/60c per cell; all `estimate`/`low` provenance | read-only; no mutation; `ignoredMarketReadArgs` echoes unused filters (`markets.ts:2033`) | quote includes `unitPriceCents`, `available`, ETAs, `shockIds`, standing multiplier | **Pass** — source-verified |
| Current stand/quality state visible? | `get_field_status` row: soil, stages, zone rows, `floweringHotDays` (`observability.ts:712`), establishment factors, water budget | `field.cropStand`, `field.zones`, `field.soil` | read-only, 25-row cap (`pagingError`) | alerts from `fieldDecisionProjection`, weed/resistance advice | **Pass** — source-verified |
| No-input options / cost levers visible? | `get_profit_levers` → `visibleValidatedProfitOpportunities`, `fullOpportunityReport`, advisory band labelled `settlementAuthority: false` (`profit-levers.ts:31-76`) | state-derived opportunity seam | read-only; no settlement | each lever carries prerequisite tool names | **Partial** — generic levers only; no *flower low-input* lever (MI-14, Low) |
| Next enabling tool visible? | `get_observation` alerts/deadlines/opportunities; `get_field_status` weed alerts name `scout_field` | `buildObservation` (`observe.ts`), `observe-alerts.ts` | read-only | `enablingTool` hints validated by `enabling-tool-integrity.ts` | **Pass** — source-verified |

## Complete trace

- **Handler → engine mutation:** these are read-only tools; `invoke` returns the same `state` reference. `get_input_market` calls `inputMarketQuote` over every catalog product (`markets.ts:2048-2057`); `get_profit_levers` calls `visibleValidatedProfitOpportunities`/`fullOpportunityReport`.
- **Scheduler/Night caller:** none (reads).
- **Persisted state + invariants:** unchanged; `assertStateInvariants` runs on the tick independently.
- **Observation/alert:** `buildObservation` is the primary grounded read; `lat.md/tool-catalog.md:15` documents `get_observation` at order 0 and the phase-`*` observability reads.
- **Ledger/NAV settlement:** none on these reads; `get_profit_levers` explicitly labels its `advisoryBand` `settlementAuthority: false` so it cannot be mistaken for a cash quote (source-verified).

## Finding carried forward

- **MI-14 (Low)** — no first-class low-input flower preset or lean/no-cooler tier is discoverable through `get_profit_levers`; the persona must infer the strategy from catalog prices and docs. See `findings-and-fixes.md`.
