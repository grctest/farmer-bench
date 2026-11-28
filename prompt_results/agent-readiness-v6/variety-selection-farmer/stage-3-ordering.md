# Stage 3 — Ordering

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/inputs.ts#inputsToolEntries; schema: seed product/item, quantity/qty, variety/varietyId, refuge args | source-verified |
| Reachable | Partially functional | inputs domain; M/A/E | source-verified |
| Executed | Partially functional | placeInputOrder, seedOrderDepositCents, seedOrderRefugeCheck, supplierOrderFill, relicenseSeedLot (engine/input-market.ts); Night caller: Delivery tick via Night | source-verified |
| Effective | Partially functional | Next-morning delivery, deposit, refuge gate, variety stock window, supplier shock/strike, stock caps, COD; pendingInputs | source-verified |
| Observable and recoverable | Partially functional | Observed opportunities/deadlines; source symbols: tools/registry/inputs.ts#inputsToolEntries | source-verified |
| Settled and durable | Partially functional | Deposit/refund ledger; state/invariants: pendingInputs + lot seam persisted | source-verified |
| Repeatable and economical | Partially functional | seedProductIdForVariety creates the SKU at order time (catalog/varieties.ts:73); seed-unit coverage vs seedRateSeedsPerAcre/varietySeedCostCentsPerAcre is checked only at completion, not order time (VS-03). Refuge gate uses saved-trait flag without planted-stand evidence (VS-04). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | order_input (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | seed product/item, quantity/qty, variety/varietyId, refuge args | source-verified |
| Registration entry (exactly one) | tools/registry/inputs.ts#inputsToolEntries | source-verified |
| Availability predicate | inputs domain; M/A/E | source-verified |
| Handler | placeInputOrder, seedOrderDepositCents, seedOrderRefugeCheck, supplierOrderFill, relicenseSeedLot (engine/input-market.ts) | source-verified |
| Engine mutation | Next-morning delivery, deposit, refuge gate, variety stock window, supplier shock/strike, stock caps, COD; pendingInputs | source-verified |
| Scheduler / Night caller | Delivery tick via Night | source-verified |
| Persisted state and invariants | pendingInputs + lot seam persisted | source-verified |
| Observation / alert | Observed opportunities/deadlines | source-verified |
| Ledger / NAV settlement | Deposit/refund ledger | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

seedProductIdForVariety creates the SKU at order time (catalog/varieties.ts:73); seed-unit coverage vs seedRateSeedsPerAcre/varietySeedCostCentsPerAcre is checked only at completion, not order time (VS-03). Refuge gate uses saved-trait flag without planted-stand evidence (VS-04). source-verified.

## Findings touching this stage

- **VS-03 [Low, OPEN]** — Seed units vs inventory units normalized only at completion
- **VS-04 [Low, OPEN]** — Stewardship audit clears refuge without planted-stand evidence

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
