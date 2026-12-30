# Stage 12 — Unsellable and failed output

## Scope

Barley lot failures: 15% severe moisture gate, malting loss (protein outside
9–12.5%, moisture >13.5%, germination <95%, cumulative quality <0.75),
Fusarium/DON rejection. Required fallback: feed-grade spot sale,
`CONTRACT_FALLBACK_FACTOR = 0.8` without a buyer, drying/reconditioning, feed
diversion, hard stop rather than a cash mint; `contractSettlementMode`,
`mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, residue/traceability holds
and `assertStateInvariants` prevent rejected lots becoming cash or double-sale.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `sell_spot` (feed-grade spot), `settle_elevator`, `settle_specialty_contract`, `sell_direct`, `manage_storage#dry_batch`, `manage_harvest` (straw fate), disposal paths. |
| Reachable | pass | A wet lot is refused with `ELEVATOR_REJECTED` naming `manage_storage` and `action: dry_batch`; after drying the lot is sellable. |
| Executed | pass | `assertLotSaleable`/`elevatorMoistureDisposition` gate every grain outlet; `settledLotPriceCents` returns zero-price refusal + `disposal` (disposal cost, no cash) for `zeroPayable` refusals; `cropQualityRefusal` returns `sample` for DON ≥50. |
| Effective | pass | Severe moisture >15% → every outlet refuses until drying; DON ≥50 or `fusariumRejected` → grade `sample` (zero payable, disposal path), cannot be paid at malting. `CONTRACT_FALLBACK_FACTOR = 0.8` prices an uncontracted barley lot. `grainGradeAfterStorageDays` ages malting→feed→sample. |
| Observable | pass | `get_field_status`/`get_storage_status`/lot readout expose `donRiskPct`, `fusariumRejected`, `mycotoxinRiskIndex`, `grade`, `sampleGradeSuspected`, `blockedReason`, `blockedTool`; refusal responses carry reason + `disposal`. |
| Settled / durable | pass | `consumeInventoryQuantity` removes a sold lot; ledger posts once; invariants reject duplicate/negative lots; invariants sweep registered (`assertStateInvariants` occ 29). |
| Repeatable / economical | not probed | No fixed-seed run. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `sell_spot`, `settle_elevator`, `manage_storage#dry_batch`, `dispose_*`, `sell_direct` |
| Schema | lotId, quantity; caller price/grade ignored |
| Registration | `markets-tool-sell-spot.ts`, `logistics.ts`, `storage.ts` |
| Availability | sale must pass `assertLotSaleable`; specialty requires `malting_spec` docs |
| Handler | `settledLotPriceCents` → refusal/disposal; `cropQualityRefusal`; `refusedSaleDisposal` |
| Engine mutation | refusal returns state unchanged; disposal consumes lot and debits cost |
| Scheduler / Night | `market-system.ts` Night mycotoxin/grade aging; invariants each tick |
| Persisted state | lot refusal fields, `disposal` record, ledger `losses` line, inventory |
| Observation / alerts | blocked reason/tool on lot/field; sample-grade suspicion |
| Ledger / NAV | zero cash on refusal; disposal cost posted; NAV drops with lot |
| Evidence | `source-verified` |

## Checks and outcomes

- Severe moisture: 15% gate in `grain-handling.json` barley profile, enforced
  via `assertLotSaleable` (spot/elevator/direct) and Night block; refusal
  enables `dry_batch`.
- Malting loss fallbacks: `maltingBarleyQuality` returns `graded: feed`.
  Education path: drying to ≤13.5% or scripting `feed` spot sale. No path
  currently upgrades feed→malting after drying (F-01).
- DON: `donAdjustedMycotoxinRisk` at ≥50 → `sample` with `zeroPayable: true`;
  `settledLotPriceCents` swaps in a disposal fallback (`refusedSaleDisposal`)
  that is a cost, not cash. `effectiveGradeForLot` also grades sample on
  mycotoxin ≥50.
- Double-sale: `consumeInventoryQuantity` + lot id key + invariants + idempotent
  settlement ticket keys stop a lot being sold twice.
- Traceability/residue: `phiViolated` forces `sample`; `refusalReason` carried
  on lot; `mycotoxinRiskIndex`/DON persist.
- Hard stop: if no buyer and `no_contract` refusal applies to contract-gated
  crops (barley), `settledLotPriceCents` returns the no-contract refusal; the
  fallback occurs at harvest settlement via `CONTRACT_FALLBACK_FACTOR`, not a
  free cash mint.

## Findings

- F-01 (High): `feed`-graded dried lot never re-grades to malting (affects
  recovery of the premium).
- F-03 (High): malting lot can be dried at 60 °C without damage.
