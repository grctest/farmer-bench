# Gate 8 — Valued and refused correctly

**Verdict: Partially functional (source-verified).** Pork/piglet/cull outlets consume the same
persisted health, grade, withdrawal, quarantine, welfare and safety truth, and `swineCarcassGrade`/
`swineCarcassGradeForHerd` is wired at each outlet. One outlet weight-authority mismatch remains
(F-04).

## Trace tuple

| Element | Swine truth |
|---|---|
| Public tool/action | `manage_livestock action:sell/auction/processor_delivery`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, `get_cull_quote` |
| Handler | `sellLivestock`, `registry-livestock-depth.ts` (auction/processor_delivery), `animal-care.ts#cull_livestock`, `animal-care.ts#process_livestock`, `markets.ts#send_to_processing`, `markets.ts#sell_product`, `registry-livestock-sales.ts#sellLivestockProduct` |
| Engine mutation | `livestockSaleGate` (no state on refusal), `removeHead`, `liveHeadSaleGateBlock`, `processorDeliveryAcceptance`, `swineCarcassGradeForHerd` |
| Scheduler / Night caller | not applicable (sale-time) |
| Persisted state | `treatments`/withdrawal, `disease`/quarantine, `quarantineUntilDay`, `clinicalSick`, `conditionScore`, `healthPct`, `avgWeightKg`, `welfare`; minted lot `processingQuality.grade` |
| Observation / alert | gate code + `enablingTool`; `swineCarcassGradeForHerd` grade |
| Recovery action | `treat` before sale; `standstill_status`; `feed`; `quarantine_herd` |
| Buyer / disposal gate | **all outlets** call `livestockSaleGate`; `processorDeliveryAcceptance` (welfare floor `DELIVERY_WELFARE_FLOOR` = 50, weight bounds, capacity); `gradedLotSaleGate` on lot sale |
| Ledger / NAV | `gradeMultiplier` on `livestockProductLotAmounts`; `postLedgerEntry` once; `cullSettlementCents` breakdown in `auctionSale` |
| Source symbol & evidence | `livestock-sale-gate.ts#livestockSaleGate`, `livestock-processing.ts#swineCarcassGrade`, `#swineCarcassGradeForHerd`, `#processorDeliveryAcceptance`, `#cullSettlementCents`, `market-sale-paths.ts#gradeMultiplier`, `animal-enterprises.ts#livestockProductLotAmounts`; **source-verified** |

## Outlet parity (verified)

- **`process_livestock`** (animal-care): `livestockSaleGate` → `swineCarcassGradeForHerd` → grade
  multiplier into `livestockProductLotAmounts` → `removeHead` → minted `pork` lot with
  `processingQuality.grade` and `origin.herdId`.
- **`send_to_processing`** (markets): `livestockSaleGate` → `swineCarcassGradeForHerd` →
  `processorDeliveryAcceptance` → carcass payout (dressing share 0.74) → receivable scheduled;
  refuses unweighed swine.
- **`processor_delivery`** (livestock-depth): `livestockSaleGate` → welfare floor →
  `processorDeliveryAcceptance` → grade.
- **`sell_product`** (markets): `gradedLotSaleGate` / `lotSettlementGuard` / residue gate →
  `sellLivestockProduct`; `gradeMultiplier` applied via `livestockProductLotAmounts`; caller
  `grade`/`qualityStamp`/`buyer`/`price` are ignored.
- **`cull_livestock`** / **`manage_livestock action:sell`** / **`auction`**: `liveHeadSaleGateBlock`
  → state-derived cull price (`defaultCullPriceCentsPerHead` / `cullQuoteForHerd`); caller price
  marks are ignored (`ignoredArgs`).
- **Sick / withdrawn / quarantined / deadstock:** refused before head or cash moves
  (`CLINICAL_SICK`, `WITHDRAWAL_ACTIVE`/`WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`,
  `DEADSTOCK_NOT_SALEABLE`, `STANDSTILL_BLOCK`).
- **Downgraded carcass:** `swineCarcassGrade` emits `A`/`B`/`C`/`processing`; `gradeMultiplier`
  1.0 / 0.9 / 0.72 / 0.4 (`GRADE_DISCOUNTS` 0 / 0.1 / 0.28 / 0.6); grade is derived from persisted
  weight/condition/health/quarantine.
- **Gap F-04:** `process_livestock` lacks the weighed-pen gate that `send_to_processing` has;
  `swineCarcassGradeForHerd` reads `herd.avgWeightKg ?? 0` while payout uses
  `DEFAULT_CULL_WEIGHT_KG` (100 kg) — the same herd can be downgraded to `C` for grade but paid at
  100 kg.
- **Bypass attempts (source):** relabel (`aliases` — rejected by the buy schema, F-03), lot split,
  donation, feed diversion, custom slaughter, insurance, salvage, forced auction and ownership
  transfer all route to the same gate or are not modelled; the sale gate is checked on every
  outlet, and a `pork` lot carries the grade stamped at processing.
