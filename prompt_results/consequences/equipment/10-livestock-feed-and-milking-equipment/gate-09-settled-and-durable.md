# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `sell_product`, `sell_machine`, `repair_machine`, `calibrate_equipment`, `manage_dairy treat_mastitis/clean_spill/repair_fire/service_cooler`, `manage_livestock collect`, `mix_tmr`. |
| Registration and availability predicate | As Gate 1. |
| Handler | `registry-livestock-sales.ts#sellLivestockProduct`; `machinery-repair.ts#repair_machine`; `animal-care.ts#manage_dairy`; `inputs.ts#mix_tmr`; `livestock-tick.ts#finalizeHerdTick`. |
| Engine mutation | `postLedgerEntry` appends a balanced posting and the caller recomputes `finance.cashCents` from `accountBalanceCents(ledger,'cash')`; `postOnceKeyedLedgerEntry`/`hasLedgerOnceKey` guard repair, CIP, product-spill cleanup and mastitis treatment. Milk inventory is removed at book value and proceeds settle against it. |
| Scheduler/Night caller | Night postings (dump loss, feed consumption, maintenance) run once per Night; a second Night sees the already-updated state. |
| Persisted state | Ledger postings with `POST-` sequence and optional `onceKey`; cash; inventory; machines; herds. |
| Observation/alert | Cash and journal readouts; NAV breakdown. |
| Recovery action | Once-keyed retries return `ALREADY_SETTLED` or the unchanged state instead of posting twice. |
| Buyer/disposal outlet | The sale settlement is the same gate as Gate 8. |
| Ledger/NAV settlement | `computeNav` and `forcedLiquidationNav` read the same terminal state; `terminalSettlementPayout` posts only on the forced basis. |
| Exact source symbol | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `#postOnceKeyedLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/dairy-operations.ts#cleanDairyProductSpill`. |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

Durable and once-only: repair uses `repairLedgerOnceKey` and refuses a pending second claim; mastitis treatment, dairy CIP and product-spill cleanup each use a phase/source once key; the ledger rejects unbalanced postings and keeps a monotonic posting sequence across replay; cash is always re-derived from the journal; tank occupancy is derived from unsold milk, so a sale frees space rather than leaving a stale fill counter.

Settlement defects:

- **FB-10-07**: the Night full-dump posting is `losses` debit against `livestock_sales` credit. `profitAndLossCents` adds income and subtracts expense, so the pair nets to zero; held product units are not part of herd NAV. The dump therefore settles no economic loss in the books, although the memo says "Dumped bulk milk loss".
- **FB-10-10**: a milk-outlet refusal quotes `disposalCostCents` but the milk path posts no disposal entry and removes no milk; a separate `donate` call can dispose a lot that fails the shared food-safety block, but the milk SCC/tank refusal itself has no durable settlement.
- **FB-10-02**: a sold tank can leave `herd.tankMachineId` pointing at a machine that no longer exists; the state remains "valid" under `assertLivestock` because it only checks for a non-empty string.

No double-post was found for a retried repair, treatment, CIP or sale; the defects above are missing or mis-signed settlement, not duplicate settlement.
