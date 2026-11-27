# Stage 7 — Settlement

The fourteen-day receivable must convert to real cash on the Night path. `settleDueProcessing` is live and balanced.

## What works

- `settleDueProcessing` is defined at `src/farmbench/engine/market-system.ts:713-733` and invoked in the Night branch at `:249` (`if (clock.phase === 'night')`). It handles both cross-year (`:714-720`) and same-year (`:721-731`) due items.
- `settleProcessingItems` (`:736-773`) posts a balanced `cash` debit / `receivables` credit for each due item, recomputes `finance.cashCents` from the ledger (`:758-765`), and removes the scheduled entry (`:767-770`).
- The scheduled item is created at send time with `dueDay = slot.slotDay` (default day + 14) and `amountCents = welfareAdjustedPayoutCents` (`src/farmbench/tools/registry/markets.ts:1134-1145`), and the matching `receivables` debit is posted at `:1146-1162`.
- The Night composer wires the market system into the canonical tick order (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, [[lat.md/simulation#Tick ordering]]).

## What is broken or missing for an AI agent

- The two receivable builders diverge at year boundaries: `send_to_processing` wraps with `dueDay > 365 ? dueDay - 365 : dueDay` (`markets.ts:1137`) while `processorPickupFromSale` (`livestock-processing.ts:131-149`) uses modulo; only the former is used by this path, so a day-360 send relies on untested wrap math.
- Settlement is silent in observation: no notice or alert tells the agent a processing receivable was collected; the scheduled item simply disappears.
- `settleDueProcessing` is module-private (not exported), so an agent cannot request an early collection through a tool.

## How to fix

- Route both builders through `processorPickupFromSale` and add a day-360 parity test.
- Emit a deduplicated settlement notice with the amount and a `processing` observation view showing outstanding receivables and due days.

## Evidence

- `src/farmbench/engine/market-system.ts:249,713-773`; `src/farmbench/tools/registry/markets.ts:1134-1162`; `src/farmbench/engine/livestock-processing.ts:131-149`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`. [[lat.md/finance-night#Transfers and compliance]] [[lat.md/events-markets#Contracts and futures]]
- Probe availability: `--seed 1` blocked by EIO; settlement is source-verified, not re-run.
