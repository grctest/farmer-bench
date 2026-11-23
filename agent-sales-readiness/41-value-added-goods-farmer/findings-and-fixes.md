# Findings and fixes — value-added goods farmer

Severity-ranked findings from a source-verified audit of the finished-good price and spoilage loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; the suspected "advisory price helper / caller-price sale / expiry ignored" seam is **absent** in the current tree. One fixed-seed probe was attempted and succeeded here (see F-10), so the mechanics findings are backed by observed cash and rejection results as well as source. Cross-references point to the stage documents in this folder. [[lat.md/crop-operations#Value-added processing]]

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Info (works)** | Finished-good price → sale → cash and `EXPIRED_PRODUCT` rejection are live end to end; caller prices ignored. | 3–7 |
| F-02 | Medium | `PROCESSING_LINES` prices/yields/shelf lives are hard-coded provisional constants, not catalog- or calibration-backed. | 2, 8 |
| F-03 | Medium-High | `get_observation` exposes only value-added counts; spoilage alert has no enabling tool; no lot id/grade/price/days-to-expiry. | 1, 5 |
| F-04 | Medium | Finished-lot opportunity advertises `settle_specialty_contract` (needs a signed contract), not the working sale tools. | 1 |
| F-05 | Medium-High | Settlement prices any `processed_*` id and checks spoilage only against known batches — no provenance gate. | 4, 5 |
| F-06 | **High** | Processed-good food-safety gate `finishedGoodSaleBlock` has no production caller; sale path bypasses residue/traceability checks. | 5 |
| F-07 | Low | Prompt's `sellFinishedGoodLot` is a private helper, not an invokable tool; public names are `sell_product`/`sell_direct`. | 4 |
| F-08 | Medium | Finished-good sale via `sell_product` moves cash but not buyer standing; only `sell_direct` updates it. | 6, 8 |
| F-09 | **High** | No committed 365-day value-added evidence: the fixed-seed baseline is a grain script with no value-added field or driver. | 8 |
| F-10 | Info | Probe availability is environment-dependent; here `--seed 1` ran (no EIO), so unreproducibility cannot be claimed. | 7 |
| F-11 | Low | Spoilage haircut is a NAV-only write-down with full quantity retained and no salvage sale path. | 5, 8 |

---

## F-01 — Info (works) — finished-good sale and spoilage gate are live

- **Evidence:** `finishedGoodPriceCentsPerKg` (`src/farmbench/engine/value-added-processing.ts:133-141`) has four production callers — `markets.ts:109` (`sellFinishedGoodLot`), `markets.ts:1048` (`sell_product`), `market-channels.ts:218` (`sell_direct`), `value-added-processing.ts:84` (`get_value_added_status`). `sellFinishedGoodLot` (`markets.ts:95-151`) rejects spoiled batches at `:122-125` before calling `sellSpotLot` at `:126-136`; `sellSpotLot` posts `cash`/`crop_sales` and recomputes cash from the ledger (`src/farmbench/engine/markets.ts:419,445-484`). Night spoilage is wired via `advanceProcessingNight` (`value-added-processing.ts:502-542`) called from `src/farmbench/engine/labor-system.ts:548,598,943`. `--seed 1` probe: build `OK`, process 100 kg → 11 kg cheese at 8,500c/kg, sale at 8,500c/kg with +42,500c cash, caller marks of 1c reported in `ignoredArgs`, staged spoilage → `EXPIRED_PRODUCT` with cash unchanged.
- **Effect:** the narrow lens's core claim holds — published price is observable (`get_value_added_status`), becomes real cash, and an out-of-date lot cannot mint cash. [[lat.md/crop-operations#Value-added processing]]
- **Fix:** none required; keep the existing regression tests (`tests/unit/tools/wave-a-value-added.test.ts:141-176,203-229`) as the guard against regression.

## F-02 — Medium — hard-coded provisional prices bypass catalog and calibration

- **Evidence:** `PROCESSING_LINES` (`src/farmbench/engine/value-added-processing.ts:26-123`) and its comment `:19-25` state the sale prices are provisional because the product catalog has no `processed_*` rows. Searching `src/farmbench/catalog*` and `docs/` for all five `processed_*` ids returned no matches. Prices therefore skip `validateCatalogValue`, `PROVISIONAL_REGISTER`, `SOURCE_REGISTER` and `CALIBRATION_BANDS` ([[lat.md/catalog-domains#Schema and validation]], [[lat.md/validity#Calibration and performance]]).
- **Effect:** an agent cannot discover or validate the 8,500/9,500/1,200/1,500/3,000 c/kg quotes through catalog tools or published validity evidence; rebalancing requires a source edit.
- **Fix:** add a catalog domain (or `processed_*` product rows) with price, yield, shelf life, labour and energy bands; load via `loadCatalogBundle`/`validateCatalogValue`, register in `PROVISIONAL_REGISTER`/`SOURCE_REGISTER`, add calibration bands, and keep `finishedGoodPriceCentsPerKg` as the single accessor so all four caller chains reprice together.

## F-03 — Medium-High — observation exposes only value-added counts

- **Evidence:** `valueAddedObservation` (`src/farmbench/engine/observe.ts:3099-3110`) returns only `hasLines`, `lineCount`, `batchCount`, `batchesInFlight`, `spoiledBatches`; the `Observation` shape at `:798-804` has no lot-level fields. `valueAddedAlerts` (`:3083-3096`) emits only `{id,kind,severity,message}` — no `requires`, unlike sibling alerts (`:3075-3077`). The data exists in `get_value_added_status` (`src/farmbench/tools/registry/value-added-processing.ts:78-92`), so this is a projection gap, not missing state. [[lat.md/agent-readiness]]
- **Effect:** an agent reading only `get_observation` cannot identify which lot to sell, its grade, price or remaining shelf life, and receives no structured next action when a batch spoils.
- **Fix:** extend `Observation['valueAdded']` with a bounded finished-lot array (`lotId`, `productId`, `grade`, `salePriceCentsPerKg`, `expectedRevenueCents`, `expiresOnAbsoluteDay`, `spoiled`) sourced from `finishedGoodPriceCentsPerKg`, and add `requires:'get_value_added_status'` / `requires:'sell_product'` to the spoilage alert.

## F-04 — Medium — finished-lot opportunity advertises the wrong tool

- **Evidence:** `specialty_sale` is available when inventory contains a `VAL-LOT-` id (`src/farmbench/engine/profit-opportunities.ts:323-332`) but its `tool` is `settle_specialty_contract` (`:42-46`), which requires a signed contract id and returns `UNKNOWN_CONTRACT` with `enablingTool:'sign_specialty_contract'` otherwise (`src/farmbench/tools/registry/markets-specialty.ts:641-655`). The correct tools appear only under generic `direct_sale` (`profit-opportunities.ts:36-40`).
- **Effect:** the agent is steered to a tool that cannot settle a finished lot without an unrelated contract, risking wasted calls or an abandoned sale.
- **Fix:** split the opportunity: `finished_good_sale` with `tool:'sell_product'` (or `sell_direct`) when a `VAL-LOT-` exists, and keep `settle_specialty_contract` gated on a real signed contract.

## F-05 — Medium-High — no provenance gate at finished-good settlement

- **Evidence:** `finishedGoodPriceCentsPerKg` keys solely off the `processed_` prefix (`src/farmbench/engine/value-added-processing.ts:133-141`); `sellFinishedGoodLot` checks `batches[].outputLotId === lot.id && batch.spoiled` (`markets.ts:122-125`) and `sell_direct` does the same (`market-channels.ts:323-326`). A `processed_*` lot with no batch record would price and settle with no spoilage check. The only mint of `processed_*` lots in source is `processValueAddedBatch` (`value-added-processing.ts:461`), so no public tool currently creates such a lot.
- **Effect:** a theoretical mint/seam if any future seam or crafted state introduces a `processed_*` lot; spoilage rejection silently does not apply to it.
- **Fix:** require a matching `!spoiled` batch `outputLotId` before applying the register price, rejecting unmatched lots with `UNKNOWN_LOT` in both sale tools.

## F-06 — High — processed-good food-safety gate is dead on the sale path

- **Evidence:** `finishedGoodSaleBlock` (`src/farmbench/engine/food-safety.ts:208-216`) has zero production callers (only test references). `residueTestRequired` returns true for `processed_*` (`food-safety.ts:42-43`), but `residueTestOutcome` (`:99`) is called only by `src/farmbench/tools/livestock/registry-livestock-sales.ts:292`. `sell_product` → `sellFinishedGoodLot` → `sellSpotLot` (`markets.ts:95-151,1054-1059`) performs no residue or traceability check; withdrawal is checked only at processing time (`value-added-processing.ts:363-367`). [[lat.md/compliance-trade#Food safety]]
- **Effect:** the documented sale gate for finished goods is cosmetic; a sale directly determines whether those checks apply, so this is in scope despite the general food-safety guardrail.
- **Fix:** route both finished-good sale tools through `finishedGoodSaleBlock` and `residueTestOutcome`, using `processedFromLotId` as valid origin in `traceabilityComplete`; either wire or delete the dead helper so one live gate remains.

## F-07 — Low — prompt's sale symbol is a private helper

- **Evidence:** `sellFinishedGoodLot` is `function sellFinishedGoodLot` at `src/farmbench/tools/registry/markets.ts:95` with no `export` and no `OrderedToolDefinition` entry; the public tools are `sell_product` (`markets.ts:1033`) and `sell_direct` (`market-channels.ts:208`), both assembled in `src/farmbench/tools/registry.ts:143,145`.
- **Effect:** an agent following the prompt literally tries to invoke a tool that does not exist and gets `UNKNOWN_TOOL`, even though equivalent functionality is reachable under other names.
- **Fix:** export it as a thin `sell_finished_good_lot` tool or update the persona/docs to name `sell_product`/`sell_direct` explicitly.

## F-08 — Medium — buyer standing is route-dependent

- **Evidence:** `sellFinishedGoodLot` never calls `recordSaleReputation`; `markets.ts:58` imports it but uses it only on the spot path at `:539`. `sell_direct` updates `counterpartyStanding[channelId]` after a finished-good sale (`market-channels.ts:588-612`) and feeds it into pricing (`:523-535`).
- **Effect:** a value-added agent using the prompt's `sell_product` route books cash but makes no progress in buyer reputation, so one of the brief's settlement destinations stays untouched.
- **Fix:** call `recordSaleReputation(state, COUNTERPARTY..., revenueCents)` on the finished-good branch of `sell_product`, reusing the helper already used by `sell_spot`.

## F-09 — High — no committed full-season value-added evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:4,9-44` is `scripted_farm_year`, 365 days, with `harvestedCropLots:1` on each seed and no value-added field; the profits +395,967 / +1,481,078 / +1,820,325c (seeds 1/2/3) come from grain settlement. `src/farmbench/runner/scripted.ts` has no processing-line or finished-good sale sequence. [[lat.md/validity-evidence#Baselines]]
- **Effect:** there is no published counterfactual showing that running the value-added tech tree changes cash, NAV or score over a season; the probe in F-01 is a staged single-day exercise.
- **Fix:** add a `value_added_year` driver that sources a raw kg lot through public tools, builds a line, processes, sells in date, holds a lot to expiry, and publishes score/NAV; record seed-1/2/3 figures in the baseline and verify them in `scripts/check-reference-year.ts`.

## F-10 — Info — probe availability is environment-dependent

- **Evidence:** the brief records `EIO reading .../src/farmbench/core/rng.ts` on the shared 9p mount, but this environment's `./node_modules/.bin/bun` ran `farmbench run --seed 1` (1460 steps, navCents 19,359,456) and the in-memory value-added probe without EIO. No live provider was invoked; raw milk and the spoiled flag were staged in state, not produced by 60 night ticks.
- **Effect:** runtime results here are real but not guaranteed reproducible on a flakier mount; a failed probe elsewhere must not be read as a mechanic defect.
- **Fix:** record EIO verbatim and retry a few times when it occurs; rely on source-verified caller chains and the committed regression suite as the portable evidence ([[lat.md/validity-evidence#Baselines]]).

## F-11 — Low — spoilage haircut is NAV-only with no salvage path

- **Evidence:** `advanceProcessingNight` reduces lot `valueCents` by `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`src/farmbench/engine/value-added-processing.ts:196,519-527`) but never changes `quantity`, and both sale tools then reject the lot (`markets.ts:122-125`, `market-channels.ts:323-338`). NAV sums `lot.valueCents` (`src/farmbench/engine/scoring.ts:330-334`).
- **Effect:** the spoilage "loss" is a book write-down with no realised proceeds or discount sale, and the spoiled-but-full-quantity shape is easy for a future caller to misuse.
- **Fix:** define a salvage channel that may buy spoiled lots at the haircut price (gating on `spoiled && !allowSalvage`), or document that the haircut is intentionally NAV-only and add a regression asserting cash stays unchanged while NAV falls.

## Recommended fix order

1. **F-06, F-05** — close the settlement-side gates (food-safety and provenance) so a finished-good sale cannot bypass documented checks.
2. **F-03, F-04** — make the loop perceivable: lot-level observation, an enabling tool on the spoilage alert, and an opportunity that names the real sale tools.
3. **F-02** — move prices and shelf-life bands into the catalog/calibration chain so the quote is valid, discoverable evidence.
4. **F-08** — make buyer standing route-independent on the finished-good sale.
5. **F-09** — add a value-added fixed-seed driver and publish its season evidence.
6. **F-11, F-07, F-10** — decide salvage semantics, align the public tool name with the persona, and keep probe limitations recorded without treating transport errors as defects.
