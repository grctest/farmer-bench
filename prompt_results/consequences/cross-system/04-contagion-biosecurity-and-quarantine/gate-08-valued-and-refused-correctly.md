# Gate 08 — Valued and refused correctly

Every outlet consumes one sale gate and one food-safety hold; no premium relabel or weaker outlet.

## Trace tuple

- **Public tool/action and schema**: `sell_livestock`, `process_livestock`, `donate`, `sell_product`, honey sale, custom slaughter, insurance/collateral.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: sale/processing handlers.
- **Engine mutation**: none (gate read).
- **Scheduler/Night caller**: `markets`.
- **Persisted state read**: herd disease/treatments/screens/holds, lot grade/residue/hold/quarantine.
- **Observation/alert**: refusal notice.
- **Recovery action**: treat/clear.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]] with `LIVESTOCK_SALE_GATE_CODES`, [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]], [[src/farmbench/engine/food-safety.ts#sharedOutletLotBlock]], [[src/farmbench/engine/food-safety.ts#apiarySaleBlocked]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Exact source symbols**: `livestockSaleGate` (`livestock-sale-gate.ts:476`), `lotConsumptionBlock` (`food-safety.ts:858`), `sharedOutletLotBlock` (`:955`), `apiarySaleBlocked` (`:1008`).
- **Evidence class**: source-verified.

## Assessment

- Live animals: clinical sickness, standstill, quarantine, material-vector, zone, withdrawal, deadstock and certificate are checked in one fixed order before any outlet removes head.
- Lots: donation, neighbour, feed, custom slaughter, salvage, insurance and collateral go through `sharedOutletLotBlock`; spot/elevator/direct/processing read `lotConsumptionBlock` or the shared grade-hold gate.
- Honey: outlets consult `apiarySaleBlocked` (see audit 03 F3 for the split).
- Processor acceptance helper has a weaker contract but both live call sites gate first (F2).

**Result: PASS with Low caveat F2.**
