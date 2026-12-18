# Stage 7 — Finance

**Question.** Do wear, breakdown, lay-up and repair post real ledger cost rather than
a notice-only record?

**Docs consulted.** `lat.md/finance.md#Ledger` ("Every money movement is a balanced
posting ... a posting that does not balance is rejected"), `lat.md/finance.md#Once-only
settlement keys`, `lat.md/machinery-labor.md#Machinery wear` (repair debit basis,
`postOnceKeyedLedgerEntry` guards), `lat.md/machinery-labor.md#Acquisition and
auctions` (lay-up), `lat.md/machinery-labor.md#Shop, parts and preventive
maintenance`.

## What works (source-verified)

- Global authority: `src/farmbench/engine/ledger.ts#postLedgerEntry` rejects
  unbalanced postings, `#accountBalanceCents` derives `finance.cashCents`, and
  `#postOnceKeyedLedgerEntry`/`#hasLedgerOnceKey` are the shared once-key guards.
  `assertStateInvariants` reconciles ledger cash with `finance.cashCents`.
- Postings attributable to this lens (all with live caller chains):
  | Event | Posting | Live caller chain |
  |---|---|---|
  | Wear / decay | Recomputes `resaleValueCents` (NAV write, no cash) | `machinery.ts#withRecomputedResale` ← `applyMachineWear` ← `machinery-system.ts#createMachinerySystem#run` |
  | Lay-up (tool) | `repairs` debit / `cash` credit 8,500¢ | `registry/machinery-logistics.ts#layUpToolEntry` → `postLedgerEntry` |
  | Lay-up (Night) | `repairs` debit / `cash` credit 8,500¢ | `machinery-system.ts#createMachinerySystem#run` → `applyMachineLayUp` → `applyEffects#post` |
  | Scheduled service due | `repairs` debit / `cash` credit `machineMaintenanceCostCents` | `machinery-system.ts#runScheduledMaintenance` (Night) |
  | `repair_machine` | `repairs` debit `totalCents`, `cash` credit labour, `inventory` credit parts; once-keyed | `registry/machinery-repair.ts#repair_machine` → `postOnceKeyedLedgerEntry` |
  | Shop `open` | pays quoted `repairQuoteCents` | `registry/shop.ts#shopToolEntries` → `shop.ts#openRepairJob` → `pay` |
  | Machine fire | `losses` debit + cleanup quote | `machinery-system.ts#settleMachineFireLoss` / `emergency-response.ts#settleMachineFireCleanup` |
- Repair and lay-up postings recompute `finance.cashCents` from the journal via
  `accountBalanceCents` (repair handler line 454; lay-up handler line 1686), so the
  payable/NAV readouts derive from the same entries — no independent counter.
- Observation surfaces the repair finance posting indirectly through the ledger and
  notices: `completeReadyRepairs` emits `REPAIR_COMPLETED` with
  `enablingTool: 'get_machinery_status'`, and lay-up emits `MACHINE_LAID_UP`
  quoting the 8,500¢. `get_financial_report`/`get_balance_sheet` expose the journal.

## What is broken or missing for the agent

- **F1 (High) — breakdown itself posts nothing.** As detailed in stage 4, the
  failure branch in `machinery-system.ts#createMachinerySystem#run` (lines 484–509)
  mutates condition/state and pauses orders but has no `postLedgerEntry` /
  `postOnceKeyedLedgerEntry`, and no `losses`/`repairs` line in that branch. The
  finance consequence is deferred entirely to a discretionary `repair_machine`/
  `manage_shop` call (or an unrelated due service). A broken, unrepaired machine is
  a dead asset with no recognized loss — precisely the "slots silently removed
  without a finance posting or notice" seam the prompt flags (the notice exists,
  the posting does not).
- **F3 (Medium)** — the automatic Night lay-up charge is a real posting the agent
  cannot pre-price or decline through the documented `layUpRequested` signal (stage
  5). It is not notice-only, but it is not agent-governed either.
- Wear's cost is a NAV write, not a cash debit, which is consistent with the docs;
  no separate wear-expense posting is expected.

## How to fix

- **F1:** add a once-keyed breakdown loss posting in the failure branch as specified
  in stage 4 (`breakdown:${machineId}:${year}:${day}:${workshopJobId}`), debiting
  `losses`/`repairs` and crediting `cash`/`accounts_payable` for the quote (or a
  published fraction), with `enablingTool: 'repair_machine'` and an insurance-eligible
  record. Guard with `hasLedgerOnceKey` before any condition write so a retry cannot
  double-post.
- **F3:** make lay-up an explicit agent action (honour `layUpRequested`) or document
  the automatic charge and expose it as a traceable ledger line with an enabling
  tool, so the agent can plan cash around it.

**Verdict for this stage:** repair/lay-up/service costs are real and once-keyed;
breakdown cost is not (F1) → the top finance gap.
