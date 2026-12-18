# Stage 3 — Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

**Verdict:** Pass. Evidence class: source-verified (no runtime re-probe).

## Reputation-consequence writers (section-3 stage 5, write side)

| Writer | Key written | Live caller | Evidence class |
|---|---|---|---|
| `reputation.ts#recordWelfareReputation` (423–441) → `#recordProcessorStanding` (307–337) | base `processor` | `markets.ts:1915–1919` after a processor delivery | source-verified |
| `reputation.ts#recordProcessorStanding` | base `processor` | `programs.ts:1812–1816` ecosystem permanence clawback (negative hit) | source-verified |
| `reputation.ts#recordCommunityReputation` (444–458) | `neighbour:<id>` | `community.ts:779` (`recordNeighbourComplaint` path) | source-verified |
| `reputation.ts#recordViolationReputation` (277–300) | `regulator` | `compliance.ts:440`, `compliance.ts:560`, `finance/compliance-night.ts:107` | source-verified |
| `reputation.ts#landlordReputationKey` (161–177) → `adjustReputation` | lease's `landlordId` | `lease-engine.ts:1626,1945`, `land-auctions.ts:723`, `community.ts:1724`, `finance/obligations-night.ts:442`, `scoring.ts:657` | source-verified |

`animal-care.ts#rehome_livestock` also credits `COUNTERPARTY.processor` by +2 (`animal-care.ts:1841–1847`), a second positive writer. All writes go through `reputation.ts#adjustReputation` (196–249), which is bounded and deterministic; regulator negatives are once-per-day deduped via `violationMarks` (209–224).

## Dispatch / execution evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Validation before handler | `runner/dispatcher.ts#invokeToolCore` applies JSON/serializability, argument size, canonical-failure 3-strike lock, phase/clock, external-labor, dry-run, undefined, prerequisite, bankruptcy, then `runner/tool-validation.ts#validateToolArgs` closed schema | source-verified |
| Alias normalization | `tools/registry-types.ts#normalizeToolArgKeys` mirrors snake→camel (including `herd_id→herdId`, `head→headCount`); applied just before `tool.invoke` in `invokeToolCore` | source-verified |
| Idempotency | `invokeTool` failure-key hashes tool name + args + phase + round; `callId` reused with different arguments cannot replay a stale result (`tools.md#Dispatcher sessions`, `dispatcher.ts#invokeTool`) | source-verified |
| Real handler reached | `markets.ts:1424` `invoke(state,args,context)`; the entry is not a placeholder (`01-exposed.md`) | source-verified |
| Synchronous mutation | Handler returns a replacement `FarmState` with head removal (`livestock-value.ts#removeHeadAndValue`), scheduled receivable item (`markets.ts:1891–1901`), ledger post (1902–1913) and persisted reputation from `standingState` (1926–1937) | source-verified |
| Work-order/resource binding | No work order is created for a processor delivery; capacity is bound synchronously through `withProcessorSlotBooking` (`markets.ts:1944–1949`, `livestock-processing.ts#withProcessorSlotBooking` 227–243) and `processorDeliveryAcceptance` checks booked head before removal (`markets.ts:1750–1760`) | source-verified |
| Scheduler/Night actually runs | `runTick` (`engine/tick.ts#runTick` 83–120) runs the canonical 16-system order including `markets`; `market-system.ts:549–550` calls `settleDueProcessing` on `phase==='night'`; executor path `market-system.ts#settleProcessingItems` (1136–1169) posts cash and removes the due item | source-verified |
| Failure codes are specific | `UNKNOWN_HERD`, `VALIDATION_ERROR` (`markets.ts:1444–1478`), `BUYER_SUSPENDED` (`buyer-standing.ts#buyerStandingBlock`), processor capacity/welfare refusals (`livestock-processing.ts#processorDeliveryAcceptance` 966–1019) | source-verified |
| State survives the tick | `assertSummaryInvariants` always and `assertStateInvariants` under `options.validate` (`tick.ts:105–118`); `assertReputation` is part of the hub (`state/invariants.ts:60,194`) | source-verified |

## Complete trace

- **Public tool/action:** `send_to_processing(process)`.
- **Exact schema / registration / availability:** as in `01-exposed.md`.
- **Handler:** `markets.ts#marketsToolEntries` order 66 invoke.
- **Engine mutation:** `livestock-value.ts#removeHeadAndValue` → `market-system.ts#livestockSaleBookValueEntries` → `postLedgerEntry` → `scheduled` receivable → `reputation.ts#recordWelfareReputation`.
- **Scheduler/Night caller:** `market-system.ts#settleDueProcessing` at night.
- **Persisted state / invariants:** `reputation`, `scheduled`, `extendedSystems.processorSlotLedger`, `ledger`, `finance.cashCents`; hub asserts each tick.
- **Observation / alert:** `get_processor_queue`, `buyerTerms`; Night notices from `market-system.ts`.
- **Ledger/NAV:** receivable posted once at send, cash collected at due day.
- **Evidence class:** source-verified; runtime not re-probed.

## Assessment

Pass. The dispatcher chain, handler, synchronous mutations, slot binding and Night settlement are all live in current source. No execution finding is open for this stage.
