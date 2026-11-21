# Stage 2 — Acquisition

The agent buys hogs (growers or a sow), orders feed and minerals, optionally mixes a TMR, and must respect housing capacity and stocking pressure. Design intent: catalog-priced purchases that post to the ledger, housing caps that bound headcount, and a provider tool schema that actually exposes the arguments a pig farmer needs (`lat.md/livestock#Livestock and apiary#Herds`, `lat.md/livestock-systems#Housing and grazing`, `lat.md/tool-catalog#Field and animals`, `lat.md/tool-domains#Schema fallbacks`).

## Intended behavior

- `buy_livestock` resolves a species from the animal catalog, checks a per-species housing cap, posts a balanced `livestock`/`cash` ledger entry, appends a purchase movement and bounded genetics records (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `src/farmbench/engine/state/invariants-livestock.ts`).
- `order_input` schedules catalog-priced feed for next-morning delivery with a deduplicated ETA notice (`src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/core/ids.ts#uniqueNoticeId`).
- Provider fallback schemas merge a common key set so native callers can express `species`/`head`/`quantityKg`/`unit` (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).

## What works now (verified seed 1)

- `buy_livestock({ speciesId: 'swine', head: 40 })` → `OK`, herd `H-002`, cost 1,200,000¢ at 30,000¢/head, `housing: 'confined'`. It appends 40 genetics records; the next `end_phase`/`end_day` succeeded, confirming the genetics-cap crash is gone (`GENETICS_LEDGER_CAP = 400`, `src/farmbench/engine/livestock-cohorts.ts:75`).
- Three `order_input` calls on the same day (cattle-grain 2000, soy-meal 1000, mineral-mix 200) all returned `OK` with distinct `PO-*` ids and the day advance succeeded — **v1 F1 FIXED**, `NOTICE-INPUT-ETA` now wrapped in `uniqueNoticeId` at `src/farmbench/tools/registry/inputs.ts:268-271`.
- `order_input` args are `product` + `quantity` (not `quantityKg`); feed lots arrive next morning (probe: `L-PO-000003` cattle-grain, etc.).
- Provider schemas now include `species`, `speciesId`, `head`, `headCount`, `quantity`, `quantityKg`, `unit`, `product` (`src/farmbench/tools/input-schema-fallbacks.ts:24-142`), merged into every fallback schema at `:145-151`. **v1 F4 FIXED.**
- `mix_tmr` is registered (`src/farmbench/tools/registry/inputs.ts:325`) but is a **dairy** top-dress (`tmr-ration`, +10% milk for 7 days); it is not part of the pig ration card and needs real `grainLotId`/`proteinLotId` lot ids.

## What is broken or missing now

- **SP-2 (Medium, STILL OPEN) — species-key drift.** `buy_livestock` matches `candidate.id === speciesId` strictly (`src/farmbench/tools/livestock/registry-livestock-sales.ts:630-638`), so `pig` or `hog` returns `UNKNOWN_SPECIES`. Meanwhile breeding uses `sow` (`BREEDING_WINDOWS`, `src/farmbench/engine/livestock-breeding.ts:37-41`), market classes use `hog` (`src/farmbench/engine/market-rhythm.ts:30-33`), calibration uses `swine_finish` (`src/farmbench/engine/calibrated-livestock.ts:26,44`), and the catalog/rations/growth/buy path uses `swine`. A breeding helper `breedingSpeciesFor` maps `swine→sow` (`src/farmbench/engine/livestock-breeding.ts:271-280`) but there is no general resolver.
- **SP-14 (Low, STILL OPEN) — cash bookkeeping drift.** `buyLivestock` sets `finance.cashCents = state.finance.cashCents - costCents` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:780`) instead of `accountBalanceCents(ledger, 'cash')` as other handlers do. Harmless while ledger and finance agree, but hygiene drift from v1 F20.
- **Housing caps are per-species constants, not the housing guide matrix.** `buyLivestock` uses `HERD_CAPACITY_CAPS[speciesId] ?? 100` (`registry-livestock-sales.ts:665`), a static ceiling; no confinement-structure capacity is checked at purchase (related to stage 5).
- **v1 F5 root cause visible here:** `animals.json:99` still lists `swine.feed = ["layer-ration"]`, which does not match the ration card; see stage 3.

## Exact fixes

1. Introduce `canonicalSpeciesId(value): string | undefined` with aliases `pig|hog|swine→swine`, `sow→swine` (breed context), `swine_finish→swine`; call it in `buyLivestock` (`registry-livestock-sales.ts:630`), `speciesForLivestockProduct`, `send_to_processing`, `manage_markets` weight lookup, `evaluateRation` and the calibration lookups. Keep `BREEDING_WINDOWS` keyed on `sow` behind the resolver.
2. In `buyLivestock:778-781`, derive cash with `accountBalanceCents(ledger, 'cash')`.
3. Make `HERD_CAPACITY_CAPS` for `swine` derive from registered confinement housing capacity (`checkHousingCapacity`, `src/farmbench/engine/housing.ts`), or at minimum document the static cap in the tool description so the agent does not assume structures bound purchases.
4. Fix `src/farmbench/catalog/data/animals/animals.json:99` `swine.feed` to the real ration components (see stage 3).
