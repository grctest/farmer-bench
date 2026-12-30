# Stage 2 — What the dealer actually does versus what it only records

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

The dealer read is not a message-only helper: `get_advice(topic=equipment)` with
`source=equipment_dealer` persists an `EquipmentAdviceRecommendation` on the
advice read, and `buy_machine` validates and consumes that persisted
`recommendationId` (matching `equipmentId` and `newOrUsed`, plus freshness).
The 0.65 accuracy / 0.20 bias draw changes the recommended stock and
`confidence`, and the conflict flag enters the quality multiplier rather than
being a display-only label. However, the quote is advice-driven rather than the
purchase-charge authority (EQD-01) and the fidelity passed to the recommendation
is inverted, so better information lowers recommendation confidence (EQD-02).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Dealer read produces a recommendation | `get_advice` with `source`/`sourceId: 'equipment_dealer'`, `topic: 'equipment'`; declared closed schema | Order 54; phase `*`; no state gate; exact source id only | `equipmentTopic` branch calls `dealerEquipmentRecommendation({sourceId, bias, accuracy, fidelity, machines, seed})`; response includes `recommendation` and `enablingTool: 'buy_machine'` | `recordAdviceRead` stores the read including `recommendation`; `adviceVisits` +1; `adviceRequestKeys` records the day key | `buildObservation` `info.adviceReads` projects the read id/topic/expiry (but not the recommendation; see EQD-06) | 0¢ visit; 0.25 owner-hours via `chargeAdviceHours`; no ledger posting | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation`; `src/farmbench/engine/info-state.ts#AdviceRead` | source-verified |
| Recommendation is consumed by the purchase | `buy_machine` optional `recommendationId`; generated fallback schema admits it | Phase `M/A/E`; `buy_machine` order 44; `machineTierAllowedFor` tier gate, cash/financing gates | `buy_machine` finds the persisted read, rejects missing/expired/mismatched recommendation with `UNKNOWN_ID` / `STALE_ADVICE` / `VALIDATION_ERROR`, then records `recommendationConsumed` | No separate asset from the read; the purchase posts one machine | `recommendationConsumed` and `recommendationConfidence` returned | Purchase price from catalog, not the recommendation | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/info-state.ts#EquipmentAdviceRecommendation` | source-verified |
| Accuracy/bias roll changes the advice | Same read; quality = `accuracy × fidelity × (1 − bias)`; `preferredNew = draw < bias × quality`; stock index = `floor((1 − quality) × n / 2)`; `confidence = round(quality, 2)` | `dealerEquipmentRecommendation` rejects non-finite quality inputs and non-dealer source | The seeded `draw` comes from `adviceReadId(...)` in `get_advice`, so it varies by day/source/topic | The resulting `equipmentId`/`newOrUsed`/`confidence` is persisted in the advice read | Published as `recommendation` | No price effect | `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` | source-verified |
| Conflict is real, not display-only | `sellsRecommendation: true` → `adviceConflictDiscount` 0.9 → `adviceQualityMultiplier` 0.405 (for 0.65/0.20); the same bias drives `preferredNew` | Conflict flag returned on `get_advice` and on `get_machinery_status` | `adviceQualityMultiplier(source.id)` enters `fidelityMultiplier`; `bias` enters `dealerEquipmentRecommendation` | Recommendation confidence and new/used choice change | `conflictOfInterest: true` in the response | n/a | `src/farmbench/engine/info-network.ts#adviceQualityMultiplier`, `#adviceConflictDiscount`; `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` | source-verified |
| Fidelity semantics | `get_advice` passes `fidelityMultiplier` (a noise multiplier, lower is better) as `fidelity` | n/a | `dealerEquipmentRecommendation` uses `quality = accuracy * fidelity * (1 - bias)` | Higher sensor/subscription/knowledge precision lowers quality | Lower `confidence` and mid-stock pick | n/a | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`; `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` | source-verified |
| Purchase effect of the quote | `buy_machine` returns `dealerQuote` (from `equipmentDealerQuote`) beside the purchase | Phase `M/A/E` | `equipmentDealerQuote` derives its own recommendation from `dealerEquipmentRecommendation` and ignores `input.equipmentId`; the actual price is `equipment.purchase_price_cents` or `used_price_cents` + option adjustments | n/a to purchase price | `dealerQuote` can name a different `equipmentId`/`newOrUsed` than the machine bought | The charge is the catalog price, not the quote's price field (they happen to be the catalog's price) | `src/farmbench/engine/quote.ts#equipmentDealerQuote`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |

## Trace

1. `get_advice` sees `topic === 'equipment'`, builds `fidelityMultiplier` from
   sensor/subscription/quality/knowledge terms, and calls
   `dealerEquipmentRecommendation` with a per-day `adviceReadId` seed.
2. The pure helper returns `{ equipmentId, newOrUsed, confidence,
   enablingTool: 'buy_machine' }` or `null` for non-dealer sources/empty stock.
   It ranks the eligible stock by descending purchase price and picks
   `floor((1 - quality) * n / 2)`, preferring new only when the seeded draw is
   below `bias * quality`.
3. The handler stores the read via `recordAdviceRead`, records the request key,
   charges 0.25 owner-hours, and returns the recommendation with
   `enablingTool: 'buy_machine'`.
4. `buy_machine` accepts an optional `recommendationId`; it finds the persisted
   read, rejects an unknown/expired read, rejects a mismatch against the
   requested `equipmentId`/`used` flag, and on success echoes
   `recommendationConsumed`.

## Defects touching this stage

- **EQD-01 (Medium):** the dealer quote is advice-driven and is not the
  purchase/repair charge authority; its `equipmentId` can differ from the
  machine actually bought in the same response.
- **EQD-02 (Medium):** the recommendation receives the noise multiplier as a
  higher-is-better fidelity, and its stock ranking ignores farm needs (fleet,
  crops, capabilities). The conflict "new" bias is only ~4% at default quality.

## Evidence class

All rows are `source-verified`. The existing ED-02/ED-03 test (recommendation
persisted and consumed; stale read rejected) is a `committed-artifact`; it was
not executed in this pass.

