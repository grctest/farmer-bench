# Gate 08 — Valued and refused correctly

Next-year buyers consume the same carried grade, hold, withdrawal and standing truth.

## Trace tuple

- **Public tool/action and schema**: next-year sale, processing, donation, collateral.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: sale/processing handlers.
- **Engine mutation**: none (gate read).
- **Scheduler/Night caller**: `markets`.
- **Persisted state read**: carried herd disease/treatments/holds, lot grade/hold, standing.
- **Observation/alert**: refusal notice.
- **Recovery action**: clear the legacy.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]], [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]], [[src/farmbench/engine/community.ts#communityStandingMultiplier]], [[src/farmbench/engine/buyer-standing.ts#buyerStandingKey]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Exact source symbols**: `livestockSaleGate` (`livestock-sale-gate.ts:476`), `settleDueCollections` (`marketing-contracts.ts`).
- **Evidence class**: source-verified.

## Assessment

A carried disease, withdrawal or hold still blocks the sale gate in the new year; a carried lot grade still caps the buyer grade; bad standing still prices contract terms through the persisted standing key. No outlet resets on rollover.

**Result: PASS.**
