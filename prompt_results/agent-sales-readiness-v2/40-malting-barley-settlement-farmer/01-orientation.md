# Orientation

## Scope

Do observation and quality reads expose protein, moisture, germination and malting contract terms before the sale?

## What works

- `get_observation` exposes the saleable lot row with `proteinPct`, `maltingProteinBandPct` `[9, 12.5]`, `germinationPct`, `moisturePct`, `cropQualityOutlook.projectedGerminationPct` and the spot quote (`src/farmbench/engine/observe-views.ts:1757-1806`, `:2463-2480`). Probe `SALE_SLICE` shows the full row for an in-band barley lot.
- `get_quality_schedule` publishes `maltingPremiumCentsPerBu: 150`, the canonical grade-discount ladder and the barley test-weight band (`src/farmbench/tools/registry/quotes.ts:416-462`).
- `get_specialty_terms { programmeId: 'malting_barley' }` returns the premium (150), the five required documents, `deliveryDay: 240`, the protein/moisture/germination obligations and the traps (`src/farmbench/engine/specialty-contracts.ts:730-756`).
- `get_market_offers` returns `specialtyContractDocs` rows for `malting_barley` (`src/farmbench/tools/registry/observe.ts:180-196`, `:1873-1878`).
- `get_spot_quote` reads the malting grade as par (450 c/bu) and the feed grade at the 12% feed haircut (396 c/bu) (`src/farmbench/engine/market-sale-paths.ts:650-690`; probe `ORIENT_QUOTES`).
- `get_field_status` has a `projectedGrainProteinPct` field with the malting band and enabling tools (`src/farmbench/tools/registry/observability.ts:779-803`).

## What is broken or missing

- **Observation drops the harvested barley lot.** `saleableLots` slices inventory sorted by id to 4 rows before quoting (`observe-views.ts:1596-1600`, `observe-views-slices.ts:109`); the opening consumables `L-001..L-004` occupy the slice and the 900-character budget trims it to one row. Probe `ORIENT_OBS_LOTS` returned `saleableIds: ["L-001"]` and none of the staged barley lots. No `saleableLotsDropped` counter exists.
- **`identityPreserved` is pruned.** It lives inside `slices.credentials`, last in `SALES_SLICE_PRUNE_ORDER` (`observe-views-slices.ts:120-138`). Probe `SALE_SLICE` shows `identityPreserved: null` even with a malting-grade lot.
- **`get_malting_n_guidance` rejects every argument.** The handler reads `fieldId`, `soilNSupplyLbAc` and `nitrogenTiming` (`observability.ts:2300-2320`) but the tool entry has no `inputSchema`, so `get_malting_n_guidance { fieldId }` returns `VALIDATION_ERROR: must NOT have additional properties` and the no-arg default is a hard-coded 20 lb/ac soil N with `rateBandLbAc: { min: 18, max: 176 }` (probe `ORIENT_N_GUIDANCE`, `N_GUIDANCE_NOARGS`, `N_GUIDANCE_ARG_REJECTED`).
- **No zoned protein projection.** `get_field_status` gates `projectedGrainProteinPct` on `field.cropStand?.cropId === 'barley'` (`observability.ts:782`), but a zoned field has no field-level `cropStand` (probe `FIELD_SHAPE`: `zoneCount: 2, fieldCropStand: null`). Probe `FIELD_STATUS` returns `projectedGrainProteinPct: null` and `projectedGrainProteinHint: null`.
- **The malting premium pointer is wrong.** `get_quality_schedule` returns `enablingTool: "sell_spot"` for the 150 c/bu premium (`quotes.ts:461`), but `sell_spot` has no malting logic (`markets-tool-sell-spot.ts:630` only comments about IP/malting premiums) and paid 448,875c net at 450 c/bu on a malting lot (probe `SELL_SPOT`).
- **Feed fallback terms are unpublished.** `MALTING_FEED_DISCOUNT_CENTS_PER_BU` is read only inside the two settlement handlers (`markets-specialty.ts:1685`, `logistics.ts:1985`) and no read tool publishes the 40 c/bu discount or the feed-price formula.
- The signed-contract delivery deadline only appears in `namedDeadlines` after signing (`src/farmbench/engine/observe-alerts.ts:866`); there is no read tool for signed specialty contract status or gate state.

## Evidence

- Source: `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 1574), `src/farmbench/tools/registry/quotes.ts#getQualitySchedule`, `src/farmbench/tools/registry/observability.ts#getMaltingNGuidance` (line 2289).
- Probe (seed 1): `orient`, `saleSlice`, `fieldReads`, `sellSpot` in [probes/malting-probe.ts](probes/malting-probe.ts); transcripts in [verification.md](verification.md).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **partial** — protein/moisture/germination and contract terms are readable, but the pre-sale read surfaces hide the harvested lot, prune the identity slice, reject the N-guidance arguments, omit the zoned protein projection and point the premium at a tool that does not pay it.
