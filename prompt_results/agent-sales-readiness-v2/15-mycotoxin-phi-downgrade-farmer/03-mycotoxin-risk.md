# Stage 3 — Mycotoxin risk

**Question:** find live callers of `mycotoxinRiskIndex`; does wet holding raise a
risk that reaches grading?

## What the docs say

- `lat.md/crops.md` (Hauling and storage): `mycotoxinRiskIndex` prices warm wet
  storage; at index 50 `effectiveGradeForLot` grades the lot `sample` at every
  grain outlet, and aeration can only lower the index.
- `lat.md/crop-operations.md` (Hauling and storage): "Every outlet prices that
  same lot through `effectiveGradeForLot` and `settledLotPriceCents` instead of
  re-deriving quality."
- `lat.md/precision-agronomy.md` (Pest pressure): `donAdjustedMycotoxinRisk` is
  the single DON-composition authority invoked inside `mycotoxinRiskIndex`.

## Live-caller chains (verified)

`src/farmbench/engine/drying.ts#mycotoxinRiskIndex` is **not** a dead seam:

- `#ownMycotoxinRiskIndexForCoStorage` → `#coStoredMycotoxinRisk` →
  `drying.ts#effectiveGradeForLot` → `market-sale-paths.ts#settledLotPriceCents`
  → `markets.ts#spotQuoteForLot` → `markets.ts#sellSpotLot`,
  `market-system.ts#settleLimitOrdersNight`, `logistics.ts` (`settle_elevator`),
  `market-channels.ts` (direct sale).
- `drying.ts#applyCoStoredRiskIndexesNight`, called by
  `market-system.ts#createMarketSystem` on the Night pass, stamps mates.
- `drying.ts#advanceWetHoldingClocks`, called by
  `market-system.ts#createMarketSystem` every phase (6+5+4+9 = 24 h/day), raises
  `wetHoldingHours` for wet lots.
- Readouts: `drying.ts#grainStorageRiskReadout` (`get_storage_status`,
  `observe-views-slices.ts`), `observe-views.ts#buildSalesObservationSlices`,
  `markets-tool-sell-spot.ts`, `bin-entry.ts#binDustFireRisk`,
  `crop-quality.ts#settlementGradeCapForLot`.

Wet holding therefore does reach grading: index ≥ 50 ⇒ `sample` ⇒ 15% quote
haircut when the quote binds (stage 4). Drying is a real remedy because
`drying.ts#clearWetClockIfDry` clears `wetHoldingHours`/`wetHoldingLimitHours`
once a moisture-removing batch reaches the catalog safe ceiling
(`dryGrainLot`, line ~854).

## Verdict

**Works, but there is no single risk authority.** Four surfaces derive the same
index from different inputs, so the number an agent reads is not the number that settles.

| Surface | Temperature | Catalog profile | Aeration equilibrium | Co-stored mates |
|---|---|---|---|---|
| `effectiveGradeForLot` (settlement) | `lotBinTemperatureC` = bin ?? grain ?? **20** | yes | yes | **yes** |
| `markets-tool-sell-spot` preview | `lotBinTemperatureC` | yes | yes | no |
| `grainStorageRiskReadout` (`get_storage_status`) | `grainTemperatureC ?? 25` | yes | yes | no |
| `SaleableLotObservation` (`buildObservation`) | fixed **25** | **no** | **no** | **no** |

Also note `src/farmbench/engine/food-safety.ts#lotBinTemperatureC` reads
`binTemperatureC`, but no `InventoryLotState` ever carries that field: the only
producer is a readout object in `quotes.ts` (~643). Settlement's "bin temperature"
is therefore always `grainTemperatureC ?? 20`.

Fixed-input probes (`bun -e`, pure functions):

```text
# observation (25 C, no profile) vs settlement fallback (20 C, flat coefficient;
# corn's profile coefficient also resolves to 1) at 18% moisture / 48 wet hours
{"threshold":50,"observationTemp25":57.6,"settlementFallbackTemp20":38.4,
 "observationSaysSample":true,"settlementSaysSample":false}

# own risk 40 in a bin whose wet mate indexes 60
{"ownRisk":40,"riskWithCoStoredMate60":55,
 "mateUpliftPushesToSample":true}

# oats profile: saleable-lot view (18% / 36 h, flat coefficient)
# vs settlement (18% / 36 h, catalog coefficient, 20 C)
{"saleableLotObservation":43.2,"saleSettlement":51.923,
 "observationSaysSample":false,"settlementSaysSample":true}
```

So the observation can both **hide** a sample downgrade (oats profile, co-storage)
and **invent** one (corn at the 25 vs 20 fallback). The settlement side is the
correct authority; the observation is the defect.

## Fix

- `observe-views.ts#buildSalesObservationSlices` and
  `observe-views-slices.ts#buildStorageObservationSlice`: derive
  `mycotoxinRiskIndex` from
  `coStoredMycotoxinRisk(ownMycotoxinRiskIndexForCoStorage(lot) ?? 0, lot.coStoredMateRiskIndexes ?? [])`
  and publish `effectiveGrade` from `effectiveGradeForLot(lot)` beside it.
- `get_storage_status`: pass `lotBinTemperatureC(lot)` (not `grainTemperatureC ?? 25`)
  so the readout uses the same temperature fallback as settlement.
- Add an invariant or a shared helper so a new outlet cannot re-derive the index
  (the repo already has the `worstGrade`/canonical-table pattern for grades).

## Evidence

Source-verified: `engine/drying.ts#mycotoxinRiskIndex`,
`#effectiveGradeForLot`, `#ownMycotoxinRiskIndexForCoStorage`,
`#coStoredMycotoxinRisk`, `#applyCoStoredRiskIndexesNight`,
`#advanceWetHoldingClocks`, `#grainStorageRiskReadout`; `engine/market-system.ts`
(phase wet clock, Night stamp, limit settlement); `engine/observe-views.ts`;
`engine/observe-views-slices.ts`; `tools/registry/observability.ts`;
`tools/registry/markets-tool-sell-spot.ts`; `engine/crop-quality.ts#settlementGradeCapForLot`,
`#donAdjustedMycotoxinRisk`; `engine/food-safety.ts#lotBinTemperatureC`.
Fixed-input probes: output quoted above.
