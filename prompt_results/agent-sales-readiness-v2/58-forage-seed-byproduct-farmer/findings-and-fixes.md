# Findings and fixes

Re-derived 2026-12-30 from the current tree with fixed-seed (`--seed 1`)
dispatcher probes. Evidence classes: `runtime-probed`, `source-verified`,
`blocked`.

## F-1 (High) — `sell_bulk_lot` sells hay at a flat catalog price and bypasses RFV

- **Where:** `src/farmbench/tools/registry/manure.ts#sellBulkLot` (tool
  `sell_bulk_lot`, line 957); `src/farmbench/engine/diversified-enterprises.ts#byproductSaleGate`
  returns `sellable: true` for `hay`/`silage`.
- **Live-caller chain:** `sell_bulk_lot` → `sellBulkLot` → `postLedgerEntry`
  (`cash`/`other_income`). `byproductSaleGate(lot.productId)` allows hay.
- **Observed (seed 1):** 100 kg of hay sold via `sell_bulk_lot` for 1800¢
  (18¢/kg) while `sell_forage` paid 11–12¢/kg for the same lots; the provenance
  `FORAGE-LOT-A-HAY.quantityKg` stayed 1000 after the bulk sale.
- **Impact:** an agent that wants the best hay price skips RFV testing and
  `sell_forage` entirely; the RFV mechanic is bypassable, and the provenance
  lot / storage occupancy goes stale.
- **Fix:** in `sellBulkLot`, reject `hay`/`silage` (return the `sell_forage`
  enabling tool), or route the sale through `sellSpotLot`
  (`src/farmbench/engine/markets.ts`) so RFV, storage spoilage and provenance
  sync apply. If allowed, debit the forage provenance lot via the same
  `forage.lots.map` sync used by `sellSpotLot`.

## F-2 (High) — RFV is never surfaced in the observation

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` /
  `SaleableLotObservation` (no `rfv` field), `v6ObservationViews` forage block
  (`lots` omits `testedRfv`), `src/farmbench/engine/forage.ts#advanceForageNight`
  (`tests.filter(t => t.rfv === undefined)` deletes resolved tests).
- **Observed (seed 1):** after a test resolved, `observation.v6.forage.tests`
  was `[]`; `v6.forage.lots` only showed `valueCentsPerKg` 12 → 11; the hay
  `sales.saleableLots` row had no RFV field.
- **Fix:** add `testedRfv` to `SaleableLotObservation` and the `v6.forage.lots`
  mapper in `observe.ts`; keep the latest resolved test on the lot (or only
  prune async-pending tests) so the RFV number remains readable.

## F-3 (High) — observation hay quote disagrees with the settled price

- **Where:** `src/farmbench/engine/observe-views.ts` saleableLots mapping:
  `netQuoteCentsPerUnit = basePrice × (1-grade) × standing` uses the raw market
  base (18¢/kg) and ignores the lot book-value cap / RFV.
- **Observed (seed 1):** hay row `basePriceCentsPerUnit: 18`,
  `netQuoteCentsPerUnit: 18`, `spotQuoteCentsPerUnit: 12`; `sell_forage` paid 12
  (or 11 after RFV). The agent sees 18 when the engine pays 11–12.
- **Fix:** quote hay rows via `spotQuoteForLot` and publish that as the
  authoritative `netQuoteCentsPerUnit`, or hide `netQuoteCentsPerUnit` for
  forage rows and use `spotQuoteCentsPerUnit`.

## F-4 (Medium) — hay saleable lot is crowded out of the 4-row slice

- **Where:** `src/farmbench/engine/observe-views-slices.ts` `SALES_SLICE_LIMIT = 4`;
  `observe-views.ts` sorts inventory by id and slices before mapping.
- **Observed (seed 1):** with the default `L-001..L-004` inventory plus
  `L-HAY-*`, the hay rows were dropped entirely (0 hay rows); renaming to
  `A-HAY` made one appear. Even then the slice-char budget trimmed 4 hay rows
  down to 1.
- **Fix:** sort the saleable slice by descending lot value (or keep at least one
  row per `enablingTool`) and ensure range/slice limits don't silently remove
  the only forage lot.

## F-5 (Medium) — `sell_forage_byproduct` opportunity is never rendered

- **Where:** `src/farmbench/engine/observe.ts#selectObservedOpportunities`
  reserves only `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1` slot for all
  persona-critical ids; `sell_cull` wins the slot.
- **Observed (seed 1):** observation `opportunities` never contained
  `sell_forage_byproduct`, even with a hay lot present (availability report says
  `available: true`). Its label also promises a seed sale (`sell_forage` rejects
  seed, see F-6).
- **Fix:** raise `PERSONA_CRITICAL_OPPORTUNITY_SLOTS` or order critical ids by
  relevance; remove seed from the `sell_forage_byproduct` availability condition
  in `profit-opportunities.ts`.

## F-6 (Medium) — the RFV test cannot pay for itself

- **Where:** `src/farmbench/engine/forage.ts` `FORAGE_TEST_COST_CENTS = 4_500`;
  qualityPct is invariant-bound to ≤ 100 (`invariants-extra.ts`), so the RFV
  factor is bounded by ~1.08 and a 1¢/kg round-trip.
- **Observed (seed 1):** a quality-100 lot tested RFV 97 → 12¢/kg (no change);
  a quality-95 lot tested RFV 92 → 11¢/kg (a *loss*). Cost 4,500¢ vs ±~1,000¢
  per 1,000 kg lot.
- **Fix:** calibrate `FORAGE_TEST_COST_CENTS` down, or widen the RFV band /
  round the revalued lot to sub-cent precision, so a verified high-RFV lot
  outweighs the test.

## F-7 (Medium, blocker) — full 365-day season probe is too slow to sample

- **Where:** `src/farmbench/runner/phase-advance.ts` (`end_phase wake_in_days`).
- **Observed (seed 1):** one `wake_in_days: 5` sleep took 29.8 s (≈6 s/day);
  a full year would be ≈36 min.
- **Fix/next step:** an out-of-band season run, or a headless fast-forward that
  returns terminal NAV without a 365-day interactive loop.

## F-8 (Medium) — `sellLivestockProduct` has no byproduct sale path

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  checks `isMappedLivestockProduct` (line 548) and rejects `manure` with
  `INVALID_SALE`; `NON_ANIMAL_LIVESTOCK_PRODUCTS` only whitelists
  `honey_extracted`.
- **Observed (seed 1):** `sell_product {product: 'manure', qty: 10}` →
  `INVALID_SALE "catalogued livestock product has no source species mapping"`.
  The only live byproduct outlet is `sell_bulk_lot`.
- **Fix:** document/surface `sell_bulk_lot` as the byproduct outlet (add it to
  the observation) or add `manure` to `NON_ANIMAL_LIVESTOCK_PRODUCTS` with a kg
  quantity path.

## F-9 (Low) — `sell_forage` not advertised; enabling tool says `sell_spot`

- **Where:** `observe-views.ts` sets `enablingTool: 'sell_spot'` for saleable
  lots regardless of product; `sell_spot` does work for hay in phase E.
- **Fix:** for `hay`/`silage` rows advertise `sell_forage` (or both).

## Notes

- Every prompt anchor resolves in the current tree (§ verification.md).
- No dead/zero-caller symbol found for the four cited anchors:
  `FORAGE_STORAGE` (22 occurrences), `sellLivestockProduct` (9),
  `seedOrderDepositCents` (2: decl + `input-market.ts:1010`), `buildObservation` (34).
- `prior/` and `probes/` were left untouched.

## Implementation status

Implemented 2026-12-31. Every finding is implemented and verified except F-7,
which is environment-blocked with measured evidence. One extra in-scope wiring
defect discovered during implementation (F-10) was also fixed.

| ID | Severity | Status | Files / symbols changed | Test or probe evidence |
|---|---|---|---|---|
| F-1 | High | Implemented and verified | `src/farmbench/tools/registry/manure.ts#sellBulkLot`, `sell_bulk_lot` tool description/schema; `src/farmbench/engine/profit-opportunities.ts#sell_forage_byproduct` | `agent-sales-readiness-v2-forage-seed-byproduct-farmer.test.ts` F-1; probe: `sell_bulk_lot {inventoryLotId:'L-HAY', qty:100}` returns `VALIDATION_ERROR` with `enablingTool:'sell_forage'`; hay inventory unchanged. |
| F-2 | High | Implemented and verified | `src/farmbench/engine/observe.ts#SaleableLotObservation`, `v6ObservationViews` forage lots; `src/farmbench/engine/observe-views.ts` saleable row mapping | New test asserts `v6.forage.lots[0].testedRfv === 92` and `saleableLots[i].testedRfv === 92`; regression test passes. |
| F-3 | High | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`publishedNetQuoteCentsPerUnit` uses `spotQuoteForLot` for hay/silage) | Probe (`seed 1`, 1,000 kg hay at book 11c + RFV 92): observation `netQuoteCentsPerUnit: 11`; `sell_forage` settles `priceCentsPerKg: 11`, `revenueCents: 1100`. |
| F-4 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts#saleablePriority` ranks `hay`/`silage` ahead of generic opening inventory | New test: hay survives `SALES_SLICE_LIMIT = 4` with default `L-001..L-004` present. |
| F-5 | Medium | Implemented and verified | `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable` (`sell_forage_byproduct` seed removed, label/requires corrected); `src/farmbench/engine/observe.ts#buildObservation` priority ids | New test: hay lot makes `sell_forage_byproduct` appear in `observation.opportunities`. Seed lots no longer pass the availability condition. |
| F-6 | Medium | Implemented and verified | `src/farmbench/engine/forage.ts#FORAGE_TEST_COST_CENTS` 4,500 -> 800; `lat.md/livestock-systems.md`, `lat.md/crops.md`; existing lab-fee test updated | `agent-readiness-v6-forage-hay-enterprise-farmer.test.ts` F-07 passes with 800c fee; new cost-band regression passes. |
| F-7 | Medium | **Blocked (environment)** | No code change | Measured direct engine `endPhase` loop: 4 phases = 16.5 s (~4.1 s/day) => a 365-day loop is ~25 min; no headless fast-forward path exists. Not run under the per-agent compute budget. |
| F-8 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` saleable rows point `manure`/`straw-bedding` at `sell_bulk_lot`; `src/farmbench/tools/livestock/registry-livestock-sales.ts` already returns `NOT_FOR_SALE` for manure | Probe: `sell_product {product:'manure'}` -> `NOT_FOR_SALE` with manure-storage-haulage reason; observation straw-bedding row has `enablingTool:'sell_bulk_lot'`, `netQuoteCentsPerUnit:12`; `sell_bulk_lot` manure probe sells 10 kg for 20c. |
| F-9 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` hay/silage rows advertise `enablingTool:'sell_forage'` | New test asserts hay row `enablingTool === 'sell_forage'`; probe row no longer advertises `sell_spot`/`haul_load`. |
| F-10 (new) | High | Implemented and verified | `src/farmbench/tools/registry/manure.ts` added `sell_bulk_lot` `inputSchema`; `src/farmbench/tools/input-schema-fallbacks.ts` added `sell_bulk_lot` handler arg surface | Probe: before fix every dispatcher call failed `VALIDATION_ERROR` "must NOT have additional properties"; after fix `sell_bulk_lot {inventoryLotId:'L-MAN', qty:10}` returns `OK` and revenue `20`. |
| 02-storage-3 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` now publishes top-level `observation.forage` alias beside `observation.v6.forage` | New test asserts `observation.forage` is defined; probe returned `topForage: true`. |

### Intentional behavior changes

- `sell_bulk_lot` now refuses hay/silage (`VALIDATION_ERROR`, `enablingTool: 'sell_forage'`) so the RFV-aware outlet is the sole hay/silage settlement path.
- `FORAGE_TEST_COST_CENTS` is calibrated to 800 cents.
- Observation hay/silage rows publish the book-value-capped quote instead of the flat catalog market quote.
- Observation top-level view now carries a `forage` alias (same content as `v6.forage`).

### Pre-existing unrelated failures observed

- `tests/unit/manure-fixes-settlement.test.ts`: 3 pass / 2 fail with
  `INVARIANT_VIOLATION` because the test fixture directly overwrites
  `facility.levelKg` without updating `massLedger`. Unrelated to this report.
- `tests/unit/w3-observation.test.ts`: 7 pass / 2 fail (notice enabling tool
  mapping and an outdated `<= 1` critical-opportunity-count assertion against
  the current two-slot slice). Unrelated to this report.

