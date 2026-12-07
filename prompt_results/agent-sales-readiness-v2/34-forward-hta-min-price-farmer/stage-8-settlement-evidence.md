# Stage 8: Settlement and evidence

The value is real, not cosmetic, for the four variants: cash or a receivable is posted, the contract status is persisted, and deferred receivables are later collected (`marketing-contracts.ts:821-893`, `1419-1446`). Shortfalls post a payable and a lien (`1289-1384`). Fees are real where wired: the forward premium and min-price fee leave cash at signing; the HTA roll and shortfall cancellation fees leave cash on roll/cancel/relief.

What is cosmetic: the HTA lock fee and basis lock fee (F34-1) and the deferred-pay storage helper (F34-2).

No fixed-seed 365-day run was executed, so the season-level economic outcome is **not re-probed**. The conclusion is limited to source-level reachability and settlement wiring.
