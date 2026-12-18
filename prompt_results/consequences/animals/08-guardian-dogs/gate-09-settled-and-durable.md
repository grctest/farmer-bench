# Gate 9 - Settled and durable

**Verdict: Partially functional.**

Every dog cash effect goes through the balanced double-entry ledger and is part of the persisted
state hash, so it survives snapshots and replay. Two writers charge before their idempotency
guard, one outlet leaves an invariant-invalid state, and the advertised liability settlement has
no reachable trigger.

## Trace tuple

- **Tool/schema**: the tools in gates 1-8.
- **Availability**: `M/A/E`; reads `*`.
- **Handler**: `registry-livestock-sales.ts`, `registry-livestock.ts`,
  `registry/species-husbandry.ts`, `registry/predation.ts`, `registry/animal-care.ts`.
- **Engine**: `ledger.ts#postLedgerEntry`, `#accountBalanceCents`;
  `livestock-value.ts#livestockSaleBookValueEntries`, `#livestockWriteOffEntries`;
  `scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.
- **Scheduler/Night caller**: `market-system.ts#settleDueProcessing`; `labor-system.ts#runNightDomainPasses`.
- **Persisted state**: `LedgerState.postings`, `finance.cashCents`, herd head/value, scheduled items.
- **Observation/alert**: gate 6.
- **Recovery action**: gate 7.
- **Buyer/disposal gate**: gate 8.
- **Ledger/NAV**: below.
- **Evidence class**: source-verified.

## Posting inventory and idempotency

| Effect | Posting | Once key / guard | Double-post possible? |
|---|---|---|---|
| Buy dog | `livestock` debit, `inventory` debit (starter feed), `cash` credit | none (each purchase is real new head) | Yes - repeated buys are additive by design |
| Walk / repair_yard / water_yard | `labor` debit, `cash` credit | per-phase claim guard checked **before** paying (`performSpeciesChore`) | Different phase same day: yes, pays again with no extra benefit (water_yard tops reserve) |
| Install control | `repairs` debit, `cash` credit | none; each call appends a control (cap 8) | Yes by design |
| Barn hygiene | `bedding` debit, `cash` credit | `recordCareTask` guard runs **after** payment | Same-phase retry pays twice, one care record (`GD-DOUBLE-CHARGE-DISPOSAL`) |
| Disposal method | `veterinary` debit, `cash` credit | `recordDisposalCareTask` guard runs **after** payment | Same-phase retry pays twice, one disposal record (`GD-DOUBLE-CHARGE-DISPOSAL`) |
| Predation kill | `losses` debit, `livestock` credit | one event per herd per Night | No |
| Mortality | `losses` debit, `livestock` credit | integer head/debt settlement | No |
| Live sale | sale book-value entry (proceeds / livestock / losses) | none | Each sale is once because head is removed |
| Auction / processing | sale book value; processing receivable then cash | processing item id; processor slot ledger | No (herd removed) |
| Guardian bite liability | `losses` debit, `cash` credit | notice stamp + `history.length===1` | Unreachable; would post once per incident if reached |

Dispatcher-level replay protection is the first line: `src/farmbench/runner/dispatcher.ts#invokeTool`
keys idempotency on `callId` plus a content hash of tool, args, phase and round, so replaying the
same call cannot repost. The table above describes *new* calls with different ids.

## NAV

- Dog herd value enters `NavBreakdown.livestock` at book value for holding and at
  `FORCED_LIQUIDATION_HAIRCUTS.livestock = 0.85` for forced liquidation.
- A newly bought dog has no opening herd, so `herdConditionCents` contributes 0
  (`livestockNavValueCents(herd, undefined) === herd.valueCents`).
- A dead/sold dog removes its `valueCents`, so NAV falls once; the sale write-off posts to
  `losses`, never to a phantom asset.
- Processing converts head into a receivable (an asset) and later cash; the receivable is inside
  the receivables NAV bucket, so value moves once from livestock to receivables to cash.

## Durability checks

- State, ledger and scheduled items are committed snapshots and hashed; replay of a seed
  reproduces the same postings.
- No wall-clock, timer or mutable module state participates in dog settlement; all dates are
  `yearIndex * 365 + day` or `clock.ticks`.
- Year rollover does not reset ledger, herd, walk, yard or assignment state.
- **Invariant risk**: after `manage_livestock action=sell` of the last dog, the herd stays at
  head 0 with `predation.guardianWalk*` set; `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState`
  throws `guardian walk stamp on an empty herd is invalid`. The next Night herd tick clears it
  (`livestock-tick.ts` lines 1816-1826), so a live run self-heals, but a snapshot committed
  between the sale and the Night tick is domain-invalid and `farmbench verify-run`
  (`src/farmbench/cli/commands/verify-run.ts`) validates the state it reads.

## Evidence

Source-verified: `ledger.ts#postLedgerEntry`; `scoring.ts` lines 670-680, 797-802, 1054-1080;
`livestock-tick.ts` lines 1816-1826; `state/invariants-livestock.ts#assertPredationState`
lines 441-453; `state/invariants.ts` line 164; `registry-livestock.ts` lines 2872-3002;
`registry-livestock-depth.ts` lines 440-503, 782-903; `market-system.ts` lines 1124-1173.
