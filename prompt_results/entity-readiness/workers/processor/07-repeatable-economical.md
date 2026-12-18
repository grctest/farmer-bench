# Stage 7 — Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

**Verdict:** Technical support **Pass** (source-derived); economic viability **Not established** (runtime not re-probed). Evidence class: source-verified for mechanics; no runtime-probed claims.

## Repeatability evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Standing persists across seasons | `reputation.ts#adjustReputation` writes into `state.reputation.counterparties`; `scenario.ts#buildStartingState` seeds once; `tick.ts#runTick` carries state forward; no year-boundary reset of `reputation` exists in `reputation.ts` | source-verified |
| A second processor delivery reads the updated score | `markets.ts:1922–1925` re-reads `getBuyerStanding` after `recordWelfareReputation`; the next `send_to_processing` reads at 1428 | source-verified |
| Per-processor repeat caveat | `resolveProcessorReputationKey` always falls back to base `processor` (`reputation.ts:345–354`), so repeated cycles move the shared base score, not a per-processor score — PROC-M1 | source-verified |
| Guard paths fail safely | `UNKNOWN_HERD`, `VALIDATION_ERROR`, `BUYER_SUSPENDED`, capacity/welfare refusals all return `state` unchanged (`markets.ts:1430–1478`, `buyer-standing.ts:222–235`, `livestock-processing.ts:966–1019`) | source-verified |
| Idempotent retry | `dispatcher.ts#invokeTool` failure-key/call-id lock; `market-system.ts#settleProcessingItems` removes the due item after posting, so a second Night pass cannot re-collect | source-verified |
| Terminal state reachable in a full season | `tick.ts#CANONICAL_SYSTEM_ORDER` (26–43) runs 16 systems per phase; `runTick` (83–120) is the canonical choke point used by the run/season harness; circuit is pure state transformation with invariants | source-verified (structure), **not** runtime-probed |
| No harness faults in a 365-day run | Not re-probed; this audit does not execute a run and no fixed-seed dispatcher probe was authorized | not verified |

## Economics — reported separately

| Question | Result | Evidence class |
|---|---|---|
| Does processor standing change payout/terms numerically? | Yes, source-derived: price multiplier `0.95 + score/1000` applied at `markets.ts:1832`; terms multiplier `0.9 + score/500` applied at `markets.ts:1439` (14-day base lag) | source-verified arithmetic |
| Is the processor sale profitable for the farm? | **Not established.** No fixed-seed 365-day run was executed; payout depends on herd value/weight, welfare grade, certification, transport and catalog price, none of which were aggregated over a season in this audit | not verified |
| Does one seed prove entity profitability? | No. The prompt explicitly forbids treating one seed or generic reference profitability as proof | not verified |

`lat.md/scoring.md#Evidence and counterfactual lanes` records committed careful-vs-control lens counterfactuals on seed 3 as a **committed-artifact**; it is dated evidence, not proof that today's source produces the same 365-day outcome. No such artifact was used to claim processor profitability here.

## Complete trace

- **Public tool/action:** `send_to_processing(process)` repeated; `rehome_livestock` and ecosystem clawback as alternate standing writers.
- **Exact schema / registration / availability:** `01-exposed.md`.
- **Handler:** `markets.ts#marketsToolEntries` order 66.
- **Engine mutation:** as in `03-executed.md` / `04-effective.md`.
- **Scheduler/Night caller:** `market-system.ts#settleDueProcessing`.
- **Persisted state / invariants:** `reputation`, `scheduled`, `ledger`, NAV via `scoring.ts#computeDetailedNav`.
- **Observation / alert:** `buyerTerms`, `get_reputation`, `get_processor_queue`.
- **Ledger/NAV:** once-keyed receivable and Night cash collection.
- **Evidence class:** source-verified (technical), not verified (economic / runtime).

## Assessment

Technically repeatable and guard-safe from source. Economic viability is explicitly not claimed: no run was executed, and the operator forbade a fixed-seed dispatcher probe. This stage does not upgrade the overall verdict beyond Partially functional.
