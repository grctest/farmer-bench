# Stage 3 — Shock record

The agent needs a real, commodity-specific shock record — category, magnitude and duration — that it can read and reason about. Records are well-formed where the system runs and unit-tested for duration/expiry, but `createSupplyShockRecord` is not named in any readable doc or committed audit, the record seam is never created in a standard year, and no public read surfaces an individual record's provenance. Treat the record layer as unverified-and-absent, not as a pass.

## What works

- When the system is wired, records are seeded and expire: tests cover "shock duration, price, rationing, substitutes and expiry" and "rolls shocks once per year, expires them and emits notices" (`lat.md/tests/unit-engine.md:765-769,2571-2575`), consistent with `createSupplyShockSystem` / `advanceSupplyShocks` (`src/farmbench/engine/supply-shocks.ts:308-335,235-305`, verified in `agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:11`).
- Catalog definitions carry the intended shape: `shock-fuel-rationing` has `category: fuel`, `price_multiplier: 1.5`, `rationing_pct: 60`, 14–60 day duration (`src/farmbench/catalog/data/supply-shocks/shocks.json`; `agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:7`). [[lat.md/catalog-domains#Registers and realism data]]
- The state seam and its validator exist: advanced-systems state holds supply-shock records (`src/farmbench/engine/state/advanced-systems-state.ts`; [[lat.md/state-seams#Manure and advanced systems]]) and `assertStateInvariants` has an advanced-systems pass covering supply-shock state (`src/farmbench/engine/state/invariants-advanced-systems.ts`; [[lat.md/invariants#Advanced systems]]).
- `get_supply_shocks` reads the seam when it exists (`src/farmbench/tools/registry/advanced-systems.ts:209-249`).

## What is broken or missing for an AI agent

- **F-07 — record creation is unverified and unreachable in the scored ruleset.** The prompt names `createSupplyShockRecord`, but no non-test `lat.md` topic doc and no committed audit artifact names a live caller for it; `lat.md/events-markets#Supply shocks and competitors` documents only `createSupplyShockSystem`, `supplyShockPriceMultiplier` and `rationedSupplyQuantity`. Direct source verification is impossible here (EIO, F-10), so this is an explicit open item rather than a confirmed pass.
- **The seam is absent in standard.** `catalogSystemOptions` returns `{}` unless `rulesetId === 'realism_v1'` (`src/farmbench/engine/systems.ts#catalogSystemOptions:68-77`, verified in `agent-readiness-v3/input-bulk-buyer-farmer/stage-5-shocks.md:13`); seed-1 `state.supplyShocks` is `undefined` at day 365 (`agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:21`). There is no record to observe in a default year.
- **No record-level observation.** `get_supply_shocks` returns active/expired summaries and per-category multipliers, but `buildObservation` has no shock block (`src/farmbench/engine/observe.ts:643`; `agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:41`) and no committed artifact shows record id, magnitude, start/end tick or affected product categories reaching an agent-visible field.
- **Catalog consumption is questionable.** `parseSupplyShockCatalog` is listed as an unused export (`scripts/unused-exports-baseline.json:16`), so the documented loader (`lat.md/catalog-loaders.md:41`) may not be the path that feeds records.

## How to fix

1. Publish the record-creation symbol in docs and confirm its seeded caller: add `[[src/farmbench/engine/supply-shocks.ts#createSupplyShockRecord]]` to [[lat.md/events-markets#Supply shocks and competitors]] with its call site in `rollSupplyShocks` (`supply-shocks.ts:194-212`), and add a seeded test asserting `category`, `magnitude`/`price_multiplier`, `rationing_pct`, start tick and expiry tick.
2. Initialize and validate the seam for any run with shocks enabled (Stage 2 fixes 1–2; [[lat.md/invariants#Advanced systems]]).
3. Extend `get_supply_shocks` / `buildObservation` with record-level detail: `id`, `category`, `affectedProductCategories`, `priceMultiplier`, `rationingPct`, `startTick`, `endTick`, and an `enablingTool: 'order_input'` hint.
4. Add at least one **output-commodity** record shape to the catalog if the sales lens is to re-quote a sale price (F-02); otherwise document explicitly that records are input-side only.

## Evidence

Committed source-verified artifacts: `agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:11,18,21`; `agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:7`; `agent-readiness-v3/input-bulk-buyer-farmer/stage-5-shocks.md:13`; `agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:41`; `lat.md/tests/unit-engine.md:765-769,2571-2575`; `scripts/unused-exports-baseline.json:16`; `lat.md/state-seams.md:23`; `lat.md/invariants.md:34`. Runtime seeded probe unavailable (environment EIO), see folder README.
