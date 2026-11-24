# Findings and fixes — variety-selection farmer (v4)

Severity-ranked, v3 IDs retained. Every v3 finding was re-opened against current source; v1/v2/v3 fixes were consulted and re-verified. Status is v4 status. Runtime limit: source-verified; no new fixed-seed probe was run.

Severity: **Critical** = profitable season impossible; **High** = zeroes yield or hides decision input; **Medium** = degraded/advisory; **Low** = discoverability. Status: **FIXED** = verified closed by applied post-v3 work; **PARTIAL** = publication/sub-item closed but headline goal unmet; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = none here.

---

## V-01 — High — FIXED — Field status publishes class, stone and compaction

**Current evidence.** `get_field_status` now includes `soilClass: field.soilClass`, `stoneLoad: field.stoneLoad ?? 0` and `compaction: field.compaction ?? 0` in its rows (`src/farmbench/tools/registry/observability.ts:187,192-193`); the same fields appear in the second field view at `:1100-1101`. **Fix:** none.

## V-02 — Medium — still-open — No per-field stress history

**Current evidence.** Field history remains `{cropId, yearIndex, yieldPerAcre}` and `buildObservation` has no stress-history view. **Exact fix:** surface the `soilMemoryYieldFactor` inputs (`engine/yield.ts:209-218`) as a bounded soil-memory observation without publishing hidden per-day truth.

## V-03 — High — still-open — Ranking inputs still undiscoverable

**Current evidence.** `get_variety_ranking` still defaults `remainingGdd` and `frostRisk` to `NaN` (`tools/registry/observe.ts:1278-1279`) and `rankVarieties` rejects non-finite values (`engine/varieties.ts:106-115`); no tool or observation publishes either value. **Exact fix:** derive both from calendar + crop GDD target + forecast when omitted, and add a `remainingSeasonGdd`/`frostRisk` view to `buildObservation`.

## V-04 — High — still-open — Two vocabularies; catalog ranker still dead

**Current evidence.** `get_variety_ranking` still calls engine-only `rankVarieties` (`tools/registry/observe.ts:1284`), while `rankCatalogVarieties` (`catalog/varieties.ts:224`) remains without a production caller. Catalog SKUs are what ordering and planting accept. **Exact fix:** route the tool through `rankCatalogVarieties` or merge both lists; add a "purchasable = rankable" invariant test.

## V-05 — High — FIXED — Catalog traits resolve at settlement

**Current evidence.** `resolveVarietyTraits` looks up the catalog row by id/crop first, maps `maturity_offset_days` to cold tolerance, `disease_resistance_pct` and `yield_potential_pct` to settlement inputs, and falls back to engine traits (`engine/crop-completion.ts:251-289`); it is called at settlement (`:519`). The v3 "catalog SKUs zero seed quality" defect is closed. **Fix:** none; keep a same-maturity engine-vs-catalog parity test.

## V-06 — High — still-open — Refuge shortfall still notice-only

**Current evidence.** `placeInputOrder` still emits `SEED_REFUGE_SHORTFALL` with "planting-side block applies at planting" (`engine/input-market.ts:786-816`), but the refuge fields are not consulted by the planting tool or `crop-completion`; the helper `refugeComplianceMet` exists (`engine/specialty-contracts.ts:247-261`) but is not used as a planting gate. **Exact fix:** persist refuge attestations into the plant `effectData` and gate `activate_work_order`/`plant_field` with `REFUGE_SHORTFALL` + `enablingTool: 'order_input'`.

## V-07 — Medium — still-open — Seed stock cap non-binding

**Current evidence.** `INPUT_STOCK_CAPS.seed = 20_000_000` (`engine/input-market.ts:239`) is checked at `:544`, but the cash check at `:695` fires first on an oversized order. **Exact fix:** evaluate `supplierOrderFill`/cap before the cash gate or lower the cap into a reachable range.

## V-08 — Medium — still-open — Seeding rate unpublished

**Current evidence.** `get_crop_guide` publishes no per-acre rate (`tools/registry/observability.ts`), while the catalog rate is ~33,500 seeds/acre (`catalog/seed-populations.ts`) and under-seeded orders settle near-zero via `populationFactor` (`tools/registry-work-order-planting.ts:303-304`). **Exact fix:** add `seedRatePerAcre`/`recommendedSeedUnits` to `get_crop_guide` and warn/reject below-band orders.

## V-09 — Low — FIXED — Recovery tool named

**Current evidence.** `LICENSE_REQUIRED` now returns `enablingTool: 'relicense_seed'` (`tools/registry-work-order-planting.ts:562-567`). **Fix:** none.

## V-10 — Medium — still-open — Lime staleness advisory-only

**Current evidence.** `limeStaleStatus` remains an observe/read input (`tools/registry/observe.ts:42,966`) and settlement uses `soilClassYieldMultiplier` only (`engine/crop-completion.ts`, comment at `:495`). **Exact fix:** apply `ceilingDragRetained` in settlement with a stale-vs-fresh yield test.

## V-11 — Medium — still-open (partial) — Stone damage off-phase

**Current evidence.** Stone load is now observable (V-01), but `stoneDamageProbability` remains a harvest-time, stone-sensitive root-crop roll in `engine/crop-completion.ts`, not an establishment effect for row crops. **Exact fix:** add an establishment roll for stone-sensitive ground.

## V-12 — Critical — PARTIAL — Published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json:16-44` records seed 1 at −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the threshold for the published flag and fails closed both ways when a published flag disagrees with recomputed profit; `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. **Caveat:** seed 1 remains unprofitable and no variety-match-specific band exists; relative ordering by fit still holds. **Fix:** none local; calibrate fixed costs/yields from external data before asserting a higher floor.

---

## v3 findings now closed by applied fixes

- **V-01** (High) — field status soil class/stone/compaction.
- **V-05** (High) — catalog SKU traits resolve at settlement.
- **V-09** (Low) — `relicense_seed` recovery hint.
- Partial: **V-12** (Critical) — publication half only: published flags verified bidirectionally, but seed 1 remains unprofitable and no variety-match band exists.

## Re-scan after the later landed change set

Re-checked all still-open findings against the subsequent commit (work-order binding, seed charged only for bound orders, grid/harvest quality, consultation/soil gating, storage/lot cleanup). **No additional finding was demonstrably closed:** `get_variety_ranking` still defaults `remainingGdd`/`frostRisk` to NaN (`tools/registry/observe.ts:1278-1279`, V-03 open); `rankCatalogVarieties` still has no production caller (`catalog/varieties.ts:224`, V-04 open); refuge shortfall is still notice-only (`engine/input-market.ts:786-816`, V-06 open); the seed cap/cash ordering is unchanged (`input-market.ts:544,695`, V-07 open); `get_crop_guide` still publishes no seeding rate (V-08 open); and lime/stone remain advisory or off-phase (V-10/V-11 open). New caveat: V-12 is PARTIAL, not FIXED — publication is truthful but seed 1 is unprofitable.

## Recommended fix order

1. V-03/V-04 — make the ranking tool actually usable and rank what is purchasable.
2. V-06 — turn the refuge notice into a real planting gate.
3. V-07/V-08 — cap and seeding-rate reachability.
4. V-02/V-10/V-11 residuals; preserve all FIXED paths with their regressions.
