# Gate 9 — Settled and durable

Inventory, cash, receivables, liabilities, standing and NAV must post once and survive
replay.

## Evidence class

`source-verified`. No dispatcher probe was run.

## Trace tuple

| Component | Source |
|---|---|
| Public tools | All mutating tools from Gates 2, 7 and 8 |
| Registration/availability | `TOOL_REGISTRY` + `availableToolsForState` + `dispatcher.invokeTool` |
| Handler | handlers return replacement `FarmState`; dispatcher commits after validation and idempotency |
| Engine mutation | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `postUncoveredObligation`, `consumeInventoryQuantity`, `removeHeadAndValue`, `sellSpotLot` |
| Scheduler/Night caller | `finance-system.ts#createFinanceSystem`; `tick.ts#runTick`; `finance/obligations-night.ts` |
| Persisted state | `FarmState.ledger` (`POST-` ids and once-key entries), `inventory`, `livestock`, `neighbours[].standing`, `programsState.applications` markers |
| Observation/alert | `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown`, `Observation.cashFlow`, `settlementBasis.persistedIds` |
| Recovery action | once-keyed by design; no second posting on replay |
| Buyer/disposal gate | zero-value disposal at `lotDisposalCostCents` (`food-safety.ts`) |
| Ledger/NAV settlement | `computeNav`, `forcedLiquidationNav`, `forcedLiquidationBreakdown`, `bankruptcyReason`, `scoreFarmRun` |
| Exact symbols / evidence | see below — `source-verified` |

## Exactly-once anchors

| Effect | Once authority | Evidence |
|---|---|---|
| General posting | `postLedgerEntry` rejects unbalanced/closed ledger; monotonic `POST-` sequence not derived from journal length | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Keyed posting | `postOnceKeyedLedgerEntry` + `hasLedgerOnceKey` | `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey` |
| Uncovered liability | `uncoveredObligationOnceKey(source, yearIndex)` + `programsState.applications` marker | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Evasion fine | `livestockEvasionFineOnceKey(movementId)` + persisted map | `engine/livestock-sale-gate.ts#postEvasionFine` |
| Drying fee | `dryerBatchFeeOnceKey`, `dryerBatchOnceKey` | `tools/registry/storage.ts` |
| Machine repair | `repairLedgerOnceKey(machineId, jobId)` | `engine/ledger.ts#repairLedgerOnceKey` |
| Burst repair | `burstIrrigationRepairOnceKey(fieldId, yearIndex)` + `burstCostPosted` | `engine/agronomy-charges.ts`, `engine/agronomy.ts` |
| Donation | `deriveDonationTransferId` (`donation-<year>-<day>-<neighbour>-<sourceId>`) | `engine/community.ts#deriveDonationTransferId` |
| Complaint mitigation | complaint record consumed; `NOTICE-COMPLAINT-RESPONDED-<id>` | `tools/registry/community.ts#respond_to_complaint` |
| Dispatcher idempotency | content hash of tool name, arguments, phase and round; reused `callId` cannot replay a stale result | `runner/dispatcher.ts#invokeTool`, `#rawCallIdKey` |

## NAV / liability durability

- `computeNav` and `forcedLiquidationNav` combine the same ledger, inventory, livestock,
  standing and bucket values; `bankruptcyReason` is the single failure authority shared by
  snapshots, dispatcher and scoring.
- `environmentalQualityBreakdown` prices `NeighbourState.standing` relative to
  `NEUTRAL_STANDING_POINTS` and neutralises donated standing so a no-cash gift cannot book
  a free NAV credit.
- `forceSale`/terminal settlement posts only on the forced basis
  (`season/attempt.ts#terminalSettlementPosting`), leaving holding attempts untouched.
- `persistence/run-store.ts` truncates retained provider turns while keeping content-addressed
  ledger/event rows, so a re-committed run converges instead of duplicating.

## Invariant checks in source

- `state/invariants.ts#assertStateInvariants` runs at the tick boundary.
- `state/invariants-standing-reload.ts` checks the standing multiplier survives reload.
- `state/invariants-foundation.ts#assertHealthEpisodeSeams` bounds `healthEpisodes`.
- `ledger.ts#assertLedgerBalanced` guards every state check.

## Gaps

- The neighbour/donation herd-level bypass (F-04/F-05) means the settlement can post cash for
  an inventory lot the authoritative gate would refuse; settlement itself is still exactly
  once, but it is the wrong sale.
- No double-post or duplicate-liability defect was found in the audited paths.

## Tool schema notes

- Settlement is driven by the same closed tool schemas as Gates 2/7/8; no free-form ledger
  tool exists. The dispatcher's `validateToolArgs` precedes every handler, and
  `postLedgerEntry` is the single posting authority.

## Verdict

**Fully functional** for settlement and durability (source-verified); the settlement
integrity caveat belongs to Gate 8.
