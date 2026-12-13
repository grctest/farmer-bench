# Findings and fixes - 27 buyer reputation

Severity is agent-readiness impact. Every finding cites a file/symbol chain; no runtime probe was run in this batch.

## Medium

### M1 - Buyer-default cascade is unreachable
- Evidence: `settleDueForwardContracts` applies the buyer haircut only when `buyerDefaultKey(contract.id)` is in `programsState.applications` (`src/farmbench/engine/marketing-contracts.ts:849-854, 867-877`). `buyerDefaultKey` (`:151-153`) is written by no tool or engine path - only read (`:316`, `:856`) and cleared on a granted appeal (`src/farmbench/tools/registry/market-channels.ts:365-380`). `lat.md/marketing-channels.md` says the same.
- Impact: a deferred-pay buyer always pays; the haircut, blacklist and default notice are dead branches, and the agent cannot simulate the event.
- Fix: add a seeded buyer non-payment event (probability keyed to buyer standing) that writes the marker, or a public `record_buyer_default` tool; otherwise delete the dead branch and document that buyer nonpayment is out of scope.

### M2 - Buyer-default hit lands on the farm and blocks the farm's deliveries
- Evidence: the reputation graph records "what second parties remember about the farm's conduct" (`src/farmbench/engine/reputation.ts:1-8`). The buyer-default branch calls `recordDefaultReputation(next, contract.buyer, haircutCents)` (`marketing-contracts.ts:1018`), lowering the farm's score with the defaulting buyer, and adds the buyer to `blacklistedBuyers` (`:955-970`), which then blocks the farm's forward settlement with that buyer (`:1099-1112`). The comment at `:930-936` claims "the buyer takes a standing hit".
- Impact: the victim of a default is penalized and locked out of delivering to the defaulter; the stated semantics are inverted.
- Fix: keep buyer standing in a buyer-keyed record separate from the farm's reputation graph (or invert the delta), and do not blacklist the buyer from the farm's deliveries unless the policy is to refuse to trade with them - in which case say so and give a reassignment path.

### M3 - `counterpartySalePriceCents` has no caller
- Evidence: `src/farmbench/engine/market-system.ts#counterpartySalePriceCents` (`market-system.ts:1458-1480`) is referenced only by its definition and public re-exports; the live price multipliers are applied directly at `markets-tool-sell-spot.ts:452`, `marketing-contracts.ts:1140`, `market-sale-paths.ts:621`, `elevator.ts:1321`, `market-channels.ts:958` and `logistics.ts:1553`.
- Impact: the prompt's named price authority is dead code; an agent or reader tracing it sees no settlement.
- Fix: delete it or route the live call sites through it so one helper is authoritative.

### M4 - Appeal is always granted; the seeded review draw is decorative
- Evidence: `appeal_contract_default` draws `reviewDraw` from seed/day/phase/buyer (`market-channels.ts:325-337`) and then sets `granted = true` unconditionally (`:338`).
- Impact: the "review" is a guaranteed approval for a 25,000-cent fee once evidence is present; the draw has no effect and misleads an agent into expecting risk.
- Fix: decide `granted` from the draw and evidence (with a published threshold), or remove the draw and document the appeal as administrative.

## Low

### L1 - `buyerChannelGate` is the honey band, not the general blacklist
- Evidence: `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` (`apiary-quality.ts:963-1005`) reads the apiary buyer band (`suspended`), while the general blacklist lives in `buyer-standing.ts:104-176` / `marketSalePaths.blacklistedBuyers`. The honey sale enforces it (`registry-livestock-sales.ts:1130-1165`).
- Impact: a buyer on the general blacklist can still clear the honey channel if its apiary band is healthy; the two "blacklists" are not unified.
- Fix: consult `buyerStandingBlock` in the honey outlet too, or document the separate systems.

### L2 - Score-band blacklist has no recovery path
- Evidence: `buyerStandingBlock` sends a band-blacklisted buyer to `get_market_standing` and only a listed buyer to `appeal_contract_default` (`buyer-standing.ts:163-176`).
- Impact: a score below 15 has no appeal or decay tool; the agent is stuck unless another event raises the score.
- Fix: allow the same appeal for band blacklisting, or publish a decay/recovery rule.

### L3 - Counters and drift from loose matching
- Evidence: `adjustReputation` increments `defaults` when the reason contains "default" (`reputation.ts:270`); `recordSaleReputation` always adds +1/+2 on settlement (`:299-307`).
- Impact: counter inaccuracy and an upward score drift with sale volume.
- Fix: pass a structured event kind and cap or scale sale gains.
