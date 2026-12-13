# Gate 08 — Valued and refused correctly

Every sale, processing, donation and collateral outlet consumes the same propagated truth.

## Trace tuple

- **Public tool/action and schema**: `sell_product`, `process_livestock`, `donate`, `send_to_processing`, insurance/collateral tools.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: sale/processing handlers.
- **Engine mutation**: none (gate read).
- **Scheduler/Night caller**: `markets`.
- **Persisted state read**: herd disease/treatment/milk hold, lot grade/hold/residue, processing quality, machine condition.
- **Observation/alert**: refusal notice.
- **Recovery action**: break the chain.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]], [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]], [[src/farmbench/engine/food-safety.ts#sharedOutletLotBlock]], [[src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock]], [[src/farmbench/engine/community.ts#neighbourSaleBlock]], [[src/farmbench/engine/community.ts#resolveDonationLot]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]], [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: `bushelOnlyLotBlock`, `NON_BUSHEL_LOT_CODE` (`market-sale-paths.ts`), `directStandingDelta` (`direct-channels.ts`).
- **Evidence class**: source-verified.

## Assessment

- Live-animal outlets gate through `livestockSaleGate` before head removal and before processor acceptance (F2 notes the helper's own defense-in-depth drift, not a live bypass).
- Lot outlets converge on `lotConsumptionBlock`/`sharedOutletLotBlock`; bushel-denominated outlets refuse non-bushel products via `bushelOnlyLotBlock`.
- Donation and neighbour sale use the same hold truth, and standing multipliers price the community consequence.
- Processing captures `processingQuality` so a later herd change cannot reprice the carcass.

**Result: PASS.**
