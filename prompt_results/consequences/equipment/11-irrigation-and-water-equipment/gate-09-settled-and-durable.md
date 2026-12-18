# Gate 9 - Settled and durable

Water/energy use, repairs, fines, crop sales, receivables, liabilities and NAV
must post once and survive replay/year rollover. All rows are **source-verified**
unless marked.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Every water mutation plus `sell_structure`, `sell_machine`, `sell_spot`, `end_phase`/`end_day` |
| Registration/availability predicate | Phase-gated |
| Handler | `water-rights.ts`, `water-operations.ts`, `infrastructure.ts`, `structures.ts`, `machinery.ts` |
| Engine mutation | `ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; `finance.cashCents` recomputed from the ledger |
| Scheduler/Night caller | `finance-system.ts#createFinanceSystem`; `tick.ts#runTick` invariant hub |
| Persisted state | Ledger postings, cash, rights/wells, field water, assets, structures, machines |
| Observation/alert | `get_balance_sheet`, `get_nav_breakdown`, notices |
| Recovery action | n/a |
| Buyer/disposal gate | Sale postings are balanced |
| Ledger/NAV settlement | See posting table |
| Exact source symbol | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` |
| Evidence class | source-verified |

**Verdict: PASS with one duplicate-charge risk.** Every live posting is
balanced and once-guarded; a pending winterisation order can be re-booked.

## Postings

| Event | Debit | Credit | Once guard |
|---|---|---|---|
| Irrigation pumping | `utilities` energy | `cash` | One posting per completion; `finance.cashCents` from ledger |
| Winterisation | `utilities` 6,000 | `cash` | Field winter stamp checked before posting (but see duplicate risk) |
| Burst repair (Night) | `repairs` 65,000 | `cash` | `postOnceKeyedLedgerEntry` key `settlement:burst-irrigation-repair:<field>:<year>` |
| Burst repair (tool, if unposted) | `repairs` 65,000 | `cash` | `burstCostPosted` marker |
| Pivot service | `repairs` 6,000 | `cash` | Condition 100 guard |
| Trough heater | `repairs` 3,500 | `cash` | `heatedTroughs` membership |
| Ice-breaking | `utilities` 600 | `cash` | Only when frozen and affordable |
| Pivot purchase | `equipment` (or loan-funded) | `cash`/loan | `equipmentOrderKey` per purchase intent per day |
| Water right | `land` | `cash` | Purchase once per call; `usedMl` carried |
| Water-system repair | `repairs` | `cash` | Condition write |
| Structure sale | `cash` + `losses` | `structures` + `other_income` | Balanced auction settlement |
| Well/pump registration | `structures` 100,000 | `cash` | Duplicate id refused by `addInfrastructureAsset` |
| Well/pump repair | `repairs` | `cash` | Condition/failure guard |

NAV reads the same state: machinery resale, structure condition basis,
`infrastructureAssetNavCents`, and `waterRightCapitalCents` (1,000c/acre,
expired rights excluded). `assertStateInvariants` enforces ledger cash =
`finance.cashCents` and `usedMl <= annualLimitMl + 1e-9`
[source-verified `lat.md/invariants.md`, `src/farmbench/engine/state/invariants.ts`].

## Replay and durability

- The dispatcher idempotency key combines `callId` with a content hash of tool,
  args, phase and round (`runner/dispatcher.ts#invokeTool`), so a retried call
  with identical content cannot replay a stale result or double-apply
  [committed-artifact `lat.md/tools.md`].
- Burst repair, pivot service and heater install all consult persisted markers
  before posting.
- Year rollover does not reset structure/machine condition, failed assets,
  sensor drift, burst stamps (absolute day) or water-right expiry; only the
  annual `usedMl` allocation resets on the next irrigation (Gate 5).

## Duplicate-charge risk

`createWinteriseIrrigationWorkOrder` guards only on the **completion stamp**
(`winterisationStatus(...).winterised`). While a winterise order is pending
(activated with a machine/operator, or queued), a second `winterise_irrigation`
or `manage_water_ops winterise` call creates another order and posts another
6,000c; `createOperationWorkOrder` has no pending-order dedupe. A cancelled or
auto-cancelled order keeps the fee with no stamp. See `findings-and-fixes.md`
FB-11-09.
