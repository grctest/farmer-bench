# Stages 5–7: Moisture gates, settlement and shortfall

## Stage 5 — Moisture gates

| Field | Value |
|---|---|
| Location | `marketing-contracts.ts:1146-1167`, `1176-1216` |
| Severe gate | catalog `elevator_severe_moisture_pct` |
| Contract spec | `maxMoisturePct` |
| Shrink/drying | `elevatorScaleShrink`, `elevatorDryingFeeCents` |
| Evidence class | source-verified |

- Above the severe elevator gate: the lot is skipped (`continue`) and is **not** excused, so it counts toward shortfall (`1149-1156`).
- Above the contract `maxMoisturePct`: counted in `moistureRejectedQuantity` and excused from shortfall (`1160-1167`, `1260-1263`).
- Between the drying gate and severe gate: paid quantity is shrunk and a drying fee is booked (`1176-1216`).

So a moisture-failing delivery is either repriced (shrink + drying) or rejected at the gate, with different shortfall treatment for the safety gate versus the contract spec.

## Stage 6 — Settlement

| Field | Value |
|---|---|
| Sale | `sellSpotLot` per candidate lot (`1217-1258`) |
| Cash vs receivable | `contract.type === 'deferred_pay' ? 'receivables' : 'cash'` (`1233`) |
| Deferred payment | `settleDueForwardContracts` pays receivables on payment day (`821-893`) |
| Status | `defaulted` / `pending_payment` / `settled` (`1419-1446`) |
| Evidence class | source-verified |

Each variant posts real value: cash for forward/hta/basis/min_price, a receivable for deferred pay that is later converted to cash. Status and receipt are persisted on the contract.

## Stage 7 — Shortfall

| Field | Value |
|---|---|
| Adder | `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT * (2 - termsMultiplier)` (`1277-1285`) |
| Payable | `accounts_payable` accrued then settled to cash (`1289-1333`) |
| Lien | `LIEN-<contractId>` scheduled (`1369-1384`) |
| Reputation | `recordDefaultReputation` (`1364-1368`) |
| Evidence class | source-verified |

`FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` (15) drives the buyback at neutral standing, scaled by buyer terms. It is a real buyback: the payable is posted and immediately settled to cash, and a crop-sale lien is scheduled. The shortfall path does **not** blacklist the buyer (comment `1334-1336`), consistent with the design docs.
