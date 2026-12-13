# Gate 8 - Valued and refused correctly (winter wheat)

**Verdict: Pass for grain and straw truth; one DON-channel gap.**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `sell_grain` spot/contract/elevator, straw sale/bale, donation, feed diversion. |
| Registration and availability predicate | `TOOL_REGISTRY`; `markets-specialty.ts` programme gates; elevator severe-moisture gate. |
| Handler | `market-sale-paths.ts#settledLotPriceCents` (:474), `#sellSpotLot`; `elevator.ts#buildSettlementTicket` (:929), `#elevatorScaleShrink` (:248). |
| Engine mutation | Lot consumed; cash/receivables posted; grade cannot be raised by a caller. |
| Scheduler/Night caller | Sale tool; Night limit orders use the same quote chain. |
| Persisted state | Grade, moisture, donRisk, sproutDamage, storageQuality, test weight. |
| Observation/alert | Refusal reason/disposal in the sale result. |
| Recovery action | Dry, divert to feed, sell at sample. |
| Buyer/disposal gate | `cropQualityRefusal`; `GRADE_DISCOUNTS` (`sample` 0.15, `US No. 2` 0.02, `sprout_damaged` 0.25, `feed` 0.12); winter wheat is contract-discounted (0.8 fallback without a contract, `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`). |
| Ledger/NAV settlement | `postLedgerEntry`; ticket lines for shrink/drying/grade/mycotoxin/mixing. |
| Exact source symbols | `settledLotPriceCents` (:474-560); `buildSettlementTicket` (:929-1040); `drying.ts#effectiveGradeForLot` (:1370); `timing-curves.ts#contractSettlementMode` (:1102), `#CONTRACT_FALLBACK_FACTOR` (:1111). |
| Evidence class | source-verified. Runtime not re-probed. |

## Truth consumption

- Persisted refusal, DON, bruise, germination and severe moisture override the caller grade.
- Straw settles as its own lot with a once-only income stamp, so grain and straw cannot double count.
- Without an open contract, wheat takes the published 0.8 spot/feed fallback at harvest; a contract restores the band.

## Gap (WW-H1)

In the whole-field harvest path, `donRiskPct` is assigned only for barley
(`crop-completion-harvest.ts` :971-978). Winter wheat computes
`diseasePressure` and a Fusarium grade factor, but the persisted DON channel
stays undefined, so `effectiveGradeForLot`, `mycotoxinRiskIndex` and the DON
refusal never see it. The zoned path does stamp DON for wheat
(`crop-zone-commit.ts` :505-530), so the two paths disagree. The catalog
elevator shrink for winter wheat is also `null` (`grain-handling.json`), so
wet wheat pays a drying fee but no scale shrink (`elevatorScaleShrink` uses 0
for a null rate) - a committed-artifact valuation gap (WW-L1).
