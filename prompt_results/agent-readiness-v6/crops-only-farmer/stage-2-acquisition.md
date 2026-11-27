# Stage 2 — Acquisition (crops-only)

**Stage verdict:** Partially functional.

**Scope:** `order_input` for seed/fertilizer/lime/crop protection, `get_input_market`, supplier shocks, bulk rules, deposits, `pendingInputs`, catalog pricing, delivery dates, inventory units and no silent consumption of undelivered seed.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | source-verified | Order/delivery tools registered. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | source-verified | Generated argument keys. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Cash/round gate. |
| Handler | `src/farmbench/tools/registry/inputs.ts:494-560` | source-verified | Consumes lots and reduces `valueCents`. |
| Engine mutation | `src/farmbench/engine/input-market.ts` | source-verified | Catalog-derived quotes. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Delivery settlements run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Input notices deduplicated by `uniqueNoticeId`. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (`pendingInputs`) | source-verified | Undelivered orders disclosed. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Deposits/balances post. |

## Positive path

Catalog-backed input orders schedule dated deliveries; `pendingInputs` lists paid-but-undelivered orders, and planting work orders do not consume seed before delivery in the current binding path.

## Negative / guard path

Supply-shock propagation is catalog-driven and source-verified only; no runtime result is claimed. Input quote arguments are engine-derived from catalog and state, not caller price.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
