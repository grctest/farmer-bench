# Stage 1 — Orientation

The agent needs to perceive forage stands, windrows, baled lots, storage and any sale/RFV opportunity before acting. The forage read surface is live — `manage_forage status` returns windrows, lots (including `testedRfv`), pending tests and cover days — but `buildObservation` does not surface a forage **sale** opportunity or an RFV outcome with an enabling `sell_forage` tool, so the value-flow path is invisible from the main observation.

## What works

- `manage_forage action=status` is a live read in `forageToolEntries` (`src/farmbench/tools/registry-work-order-forage.ts:29,103-164`) that returns each windrow (moisture, quality, rain hits, status, cure advice) and each baled lot (`id`, `cropId`, `storageId`, `quantityKg`, `qualityPct`, `testedRfv: lot.testedRfv ?? null`), plus `pendingTests`, `availableKg`, `coverDays` and `alerts`. The `testedRfv` view at `:133` reads the provenance lot, so a resolved test is observable. [[lat.md/crops#Forage enterprise]] [[lat.md/tool-catalog#Field and animals]]
- `forageAlerts` feeds `buildObservation` (`src/farmbench/engine/observe.ts:895`; import/alert assembly), so curing/rain/spoilage conditions reach the observation channel. 
- `PROFIT_OPPORTUNITIES` includes a `forage` lever — "Mow, bale and sell a forage crop" — with `opportunityAvailable` keyed on a forage crop stand (`src/farmbench/engine/profit-opportunities.ts:48-52,333-338`); `buildObservation` projects visible opportunities (`observe.ts:573,1972`). [[lat.md/tool-catalog#Info, compliance, and systems]]

## What is broken or missing for an AI agent

- **The forage opportunity advertises the wrong tool.** The `forage` lever's `tool` is `manage_forage` (`profit-opportunities.ts:50`), which only accepts `schedule` / `test` / `budget` / `status` (`registry-work-order-forage.ts:42-166`). `manage_forage` has **no sale action**; the real sale tool `sell_forage` is never named by the opportunity, so an agent following the advertised lever cannot reach the sale.
- **No RFV outcome before the sale.** The resolved `testedRfv` is visible only through `manage_forage status`'s provenance-lot list (`registry-work-order-forage.ts:133`) and never enters `buildObservation`'s opportunity/alert data, so the main observation cannot tell the agent that a high-RFV lot is ready to sell at a premium — and, per Stage 3, no premium exists anyway.
- **Buyer terms are absent.** `buildObservation` has generic `buyerStanding` bands (`observe.ts:318,1433`) but no hay/forage-specific buyer or channel terms; the `sell_forage` handler takes no channel argument (`markets.ts:951-1027`).
- Schema fallbacks: `sell_forage` has **no dedicated entry** in `input-schema-fallbacks.json`; it relies on the merged global key set (`product`, `quantityKg`, `lotId` are all present in `all`), so arguments validate but the tool's contract is undiscoverable from a per-tool schema. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

- Change the `forage` opportunity's `tool` to `sell_forage` once a baled lot exists, or add a separate `sell_forage` lever whose availability is `forage lots in inventory > 0`, and emit it with an `enablingTool`.
- Add an `RFV`/`forage` view to `buildObservation` that carries each baled lot's `testedRfv`, `valueCentsPerKg` and the exact `sell_forage` arguments (`product`, `lotId`, `quantityKg`).
- Give `sell_forage` a dedicated fallback schema entry with `product`, `lotId`, `quantityKg` and `channel`, and document that price args are ignored.

## Evidence

Source-verified: `registry-work-order-forage.ts:29-170`; `forage.ts:356-382`; `observe.ts:318,573,895,1433,1972`; `profit-opportunities.ts:48-52,333-338`; `input-schema-fallbacks.json` (`tools.sell_forage` absent; `product`/`quantityKg`/`lotId` in `all`); `markets.ts:945-1027`. Fixed-seed `--seed 1` dispatcher probe confirmed `sell_forage registered: true, domain: markets, phase: M/A/E` and that seed/byproduct ids are rejected by sale tools; probe reachable via `./node_modules/.bin/bun` only (mount EIO risk recorded in README).
