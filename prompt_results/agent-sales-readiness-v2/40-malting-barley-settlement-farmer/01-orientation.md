# Stage 1 — Orientation: can the agent see the malting spec before it acts?

## What the docs say

- `lat.md/crops.md:110` (Crop quality and rotation memory): malting barley quality is
  graded by `maltingBarleyQuality` and reads the **9–12.5% protein acceptance band**.
- `lat.md/marketing-channels.md:15-21`: specialty contracts settle through
  `contractSettlementCents` / `ipPremiumCents`; cleanout, isolation and off-type are
  independent gates; signed deliveries appear in `namedDeadlines` with the settlement tool.
- `lat.md/catalog-domains.md:19`: quality bands and published constants are catalog-audited.
- `lat.md/tools.md:29`: sales and storage slices are bounded by
  `SALES_SLICE_LIMIT` and `SALES_SLICE_CHAR_BUDGET`.

## What the code actually does

Readable surfaces that work:

- `src/farmbench/tools/registry/observability.ts#getFieldStatus` (lines 740-764) publishes
  `projectedGrainProteinPct` for a barley stand, preferring the persisted
  `field.proteinInputs.proteinPct` and otherwise deriving from soil N through
  `barleyProteinPctFromNitrogen`, plus `projectedGrainProteinHint.maltingBandPct`
  `[9, 12.5]` with enabling tools `get_malting_n_guidance` / `fertilise_field`.
- `get_inventory` returns the raw lot (`src/farmbench/tools/registry/observe.ts:421-445`),
  so after harvest the agent can read `grade`, `moisturePct`, `germinationPct` and
  `harvestReport.proteinPct` straight off the lot.
- `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:758-803`) returns
  the full malting terms: protein band, moisture ≤ 13.5%, germination ≥ 95%, documents,
  premium 150 c/bu, delivery day 240, obligations and traps.
- `get_quality_schedule` (`src/farmbench/tools/registry/quotes.ts:368-419`) publishes
  `maltingPremiumCentsPerBu: 150`, the grade haircuts (`malting: 0`, `feed: 0.12`) and
  `contractFallbackFactor: 0.8`.
- `get_market_offers` publishes `specialtyContractDocs` including the five malting rows
  (`src/farmbench/tools/registry/observe.ts:173-191`, wired at 1759-1762).
- The malting delivery deadline is pushed by `namedDeadlines`
  (`src/farmbench/engine/observe-alerts.ts:655-672`) with enabling tool
  `settle_specialty_contract` once a signed contract exists.

Broken or missing:

1. **The sales observation slice is pruned before it can show a barley lot.**
   `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` (lines 41-92) uses a
   900-character budget and a prune order that deletes `saleableLots` before
   `credentials`, `culls`, `marketPositions`. In a seed-1 probe with one malting barley lot
   in inventory, `get_observation` returned `sales` keys `["credentials"]` only: no
   `saleableLots`, no protein/moisture/`cropQualityOutlook`, no spot quote.
2. **`get_malting_n_guidance` rejects the arguments its handler reads.**
   `src/farmbench/tools/registry/observability.ts#getMaltingNGuidance` (lines 2136-2231)
   reads `fieldId`, `nitrogenTiming` and `soilNSupplyLbAc`, but its provider schema has no
   entry in `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts:297`,
   narrowed at 1406-1408). Seed-1 probe results: `{}` → OK; `{fieldId}` → VALIDATION_ERROR
   "must NOT have additional properties"; `{nitrogenTiming:'top_dress'}` and
   `{soilNSupplyLbAc:80}` → the same. The tool can therefore only answer with the default
   `soilNSupplyLbAc: 20`, `nitrogenTiming: 'pre_plant'` surface.
3. **The malting premium shown in the observation is 0 for a fresh malting lot.**
   `src/farmbench/engine/observe-views.ts:1660-1676` reads
   `(lot as {programmeId?: string}).programmeId`; harvest only stamps that top-level
   field from `field.specialtyIdentity.programmeId`
   (`src/farmbench/engine/harvest.ts:938-961`), and the planting path never writes the
   field identity programme (the only writers are `sample_lot`/`record_isolation` in
   `src/farmbench/tools/registry/markets-specialty.ts:152-184`, and `sample_lot` needs an
   inventory lot). Probe: lot without
   `programmeId` → `premiumCentsPerBu: 0`; the same lot with `programmeId` set → 150.
4. **Germination is not directly observable before sale.** The saleable-lot slice does not
   carry `germinationPct`; the only projection is
   `cropQualitySaleOverlay.projectedGerminationPct` / `germinationDecayPctPer30Days`
   (`src/farmbench/engine/crop-quality.ts:2515-2528`), which appears in
   `cropQualityOutlook` only when that (pruned) slice survives.

## What works / what is broken / fix

- Works: protein is visible at the field and on the lot; terms, band, premium and documents
  are published; the delivery deadline names the settlement tool.
- Broken: sales slice pruning, malting-guidance schema, zero premium display, indirect germination read.
- Fix: prune in importance order so `saleableLots` survives (or raise
  `SALES_SLICE_CHAR_BUDGET`); add an explicit `inputSchema`/fallback key set for
  `get_malting_n_guidance`; fall back to `lot.specialtyIdentity.programmeId` or malting grade
  in `identityPreserved`; surface `lot.germinationPct` on the saleable-lot row.

Details and severity: `findings-and-fixes.md` F3, F4, F5, F8.
