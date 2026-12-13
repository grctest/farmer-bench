# Gate 4 — Propagating (barley)

Verdict: **partial**.

## Trace tuple

- Public action: follow a cereal, skip the heading fungicide, store wet lots in a shared bin,
  sell a downgraded lot.
- Handler: `crop-quality.ts#rotationPathogenPressure` (host group `sorghum_small_grain` includes
  barley/wheat/oats/rye/sorghum, `crop-quality.ts:1612-1623`), `#refinedRotationQualityFactor`
  (`crop-quality.ts:672`), `drying.ts#binMixingSpoilageShare`,
  `market-sale-paths.ts#settledLotPriceCents`.
- Engine mutation: planting quality factor down 8% × pressure; shared-bin neighbours gain a
  moisture-spread spoilage share; a sample/DON lot is refused or discounted at every outlet.
- Spread paths verified: rotation → quality → yield; shared bin → neighbour lots → value;
  grade → sale price → cash.
- Persistence: `fieldHistory` carries the cereal to the next season; `donRiskPct` stays on the
  lot; refusal reason persists.
- Observation/recovery: spray-window alert; fungicide at head reduces disease factor; feed
  diversion.
- Buyer/disposal gate: `cropQualityRefusal` runs before `buildSettlementTicket` at every outlet.
- Ledger/NAV: price reduction posts through sale; no mint.
- Exact symbols: `crop-zones.ts#cropWeatherStress` (inoculum), `drying.ts#binMixingSpoilageShare`.
- Evidence class: **source-verified**.

## Gap

Fusarium inoculum in the stand's infection pressure counts only an exact same-crop predecessor
(`crop-zones.ts:1955`: `record.cropId === stand.cropId`), so a preceding wheat/oat crop adds no
inoculum to barley even though they share the host group elsewhere. See finding BG-4. Shared-bin
spread and sale-path propagation are wired.
