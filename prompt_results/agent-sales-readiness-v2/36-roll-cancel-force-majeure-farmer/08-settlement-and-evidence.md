# 08 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Verdict

**The value lands in cash.** All three mechanics leave a real, persisted cash/ledger effect inside the 365-day year; none is cosmetic.

## Season walk (seed 1, to day 365 evening — tick 1458)

The season ran with the engine `markets` system ticking the clock (the system that calls `settleDueForwardContracts`). All contract rows and the season end state are in `run/probe-roll-cancel.output.txt` (`### 7`).

| Contract | Action | End status | Cash effect | Reconciliation |
|---|---|---|---|---|
| `FWD-0-120-0001` | signed 517c, rolled twice (fee 400c then 300c), delivery 250 | `defaulted` after a 100 bu shortfall | roll fees −700c; shortfall settlement `-43,700c` | — |
| `FWD-0-120-0002` | signed 517c, cancelled day 120 | `cancelled` | cancel fee −1,250c | — |
| `FWD-0-120-0003` | signed 517c, relieved by force majeure, delivery day 300 | `settled` | relief reconciliation −1,250c | `reconciliationCents: 1250` |
| `FWD-0-120-0004` | signed 517c, cancelled with an out-of-band fee override | `cancelled` | cancel fee −1,250c | — |

The three fee postings are distinct, once-keyed ledger entries:

- `Forward roll fee: FWD-0-120-0001` (marketing debit / cash credit, 400c)
- `Forward cancel fee: FWD-0-120-0002` (marketing debit / cash credit, 1,250c of the `Forward cancel settlement` + fee split)
- `Force-majeure reconciliation: FWD-0-120-0003` (onceKey `FORCE-MAJEURE-RECON:FWD-0-120-0003`, 1,250c)

Season end (day 365): **cash `9,951,850c`**, **NAV `22,197,550c`** (cash 9,951,850 + inventory 308,000 + machinery 5,130,000 + structures 9,659,882 + livestock 48,000 + infrastructure 665,000 + environmentalQuality −2,900,182). No thrown errors.

## Evidence of the gate changing the outcome

- **Without recorded evidence** the claim returned `CLAIM_DENIED` and the contract stayed `open` (`### 5a`) — so the evidence gate really blocks relief.
- **With a filed record** the contract became `relieved` (`### 5d`) with all settlement fields zero, and then settled at delivery with the 1,250c reconciliation (`### 6`). The gate changes the outcome from a delivery shortfall/default (with its buyback cost) to a fixed 12.5 c/bu reconciliation.
- The relief reconciliation posts through the same ledger as the other fees and updates cash (`finance.cashCents` re-derived from `accountBalanceCents`), so the effect is not a notice-only or memo-only result.

## What is broken or missing for an AI agent

1. **Relief is unlocked globally and permanently.** A single filed weather record allows unlimited relief (see [06-force-majeure.md](06-force-majeure.md)); the season walk shows the record outlives the day it was filed. One filing + many contracts is a cheaper exit than cancel when spot is above the contract price.
2. **The reconciliation debit has no cash gate.** If cash were short on the delivery day, the ledger would still post the debit and drive cash negative (no `INSUFFICIENT_FUNDS` check in the `relievedDue` loop, `marketing-contracts.ts:1190-1235`), unlike the cancel path which checks cash first.
3. **Relief reconciliation counts only `quantity − deliveredQuantity` of the contract**, ignoring any `deliveredQuantity` on a relieved contract (which the invariant forces to zero) — fine today, but the reconciliation fee is not reported in the claim response; the agent sees `reconciliationCents` only after delivery day in `get_contract_terms`/`get_contract_settlement`.

## How to fix

- Scope and expire the force-majeure record, and require the target contract's delivery window to overlap it (finding F-03).
- Apply the same cash/`INSUFFICIENT_FUNDS` guard used by `cancel_forward_contract` to the relief reconciliation posting.
- Return the expected `reconciliationCents` in the `claim_force_majeure` response so the agent can plan for the fee.

## Evidence classes

- `runtime-probed`: `### 6` (reconciliation posting), `### 7` (season end, contracts), `### 3b`/`### 4`/`### 4b` (fees).
- `source-verified`: `marketing-contracts.ts:1183-1235`, `marketing-contracts.ts:973`, `market-system.ts:569`, `scoring.ts` (`computeNav`).
- `documented`: `lat.md/marketing-channels.md`, `lat.md/events-markets.md`.
