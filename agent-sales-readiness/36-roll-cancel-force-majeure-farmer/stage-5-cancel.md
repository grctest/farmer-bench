# Stage 5 — Cancel

`cancel_forward_contract` is exposed and genuinely settles: it prices the short bushels back at the engine spot quote plus the published shortfall adder, posts the deterministic net gain or cost to cash, closes the contract and emits a notice. The cancellation penalty and buyback therefore reach cash. Two concerns remain — the caller-overridable fee (F-02) and the complete absence of any buyer-standing effect on a voluntary cancel (F-06).

## What works

- Registration and phase: `cancelForwardContractTool` is in `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts:1716`), `name: 'cancel_forward_contract'`, `domain: 'markets'`, `phase: '*'` (`:1000-1003`). Unknown/non-open contract guards return `UNKNOWN_CONTRACT`/`PRECONDITION_FAILED` (`:1013-1021`).
- **Engine-derived buyback price.** `spotPriceCents = marketPrice(market, marketCrop(contract.cropId))` (`:1023-1024`) is passed as `spotPriceCentsPerUnit`; `contractCancelOutcome` adds `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` (15¢/bu, `marketing-contracts.ts:40,1043-1046`) to form the buyback and defaults the fee to the 12.5¢/bu shortfall-cancellation midpoint (`marketing-contracts.ts:1037-1039`). No caller price is consulted.
- **Real cash settlement.** A positive net posts `cash` debit / `marketing` credit; a negative net posts the reverse after an `INSUFFICIENT_FUNDS` check, and `finance.cashCents` is recomputed from the ledger (`:1052-1093`). The contract is written with `status: 'defaulted'`, `shortfallQuantity: remaining` and `settlementCents: outcome.netCents` (`:1094-1099,1108-1113`), plus a `CONTRACT_CANCELLED` notice (`:1114-1124`).
- **No double settlement.** The night settlement path only processes `status === 'open'` contracts (`src/farmbench/engine/marketing-contracts.ts:655-662`), so a cancelled (`defaulted`) contract is not re-settled; the immediate cash posting is the one and only cash effect. [[lat.md/events-markets#Contracts and futures]]
- The result echoes `buybackCents`, `feeCents`, `netCents`, `detail`, `contractId` and the engine `spotPriceCentsPerUnit` (`:1127-1131`).

## What is broken or missing for an AI agent

- **Caller fee override** (F-02): `numberArg(input, 'cancelFeeCents', 0)` is spread into `contractCancelOutcome` whenever positive (`:1036,1043`), letting an agent pay 1¢/bu instead of the published 10–15¢/bu band.
- **No buyer-standing consequence** (F-06): a voluntary cancel sets `status: 'defaulted'` but never calls `recordDefaultReputation`/`recordSaleReputation`, never touches `extendedSystems.marketSalePaths.counterpartyStanding`, `defaults` or `blacklistedBuyers`, and posts no standing notice. By contrast an *involuntary* shortfall in `settleDueForwardContracts` applies all of those (`marketing-contracts.ts:861-918`). The persona's "cancellation penalty" is therefore cash-only; buyer standing is unchanged. [[lat.md/marketing-channels#Forward contracts and collections]]
- The contract is marked `defaulted` rather than a distinct `cancelled` status, so downstream observers cannot distinguish a deliberate spot buyback from a delivery failure — both look like a default in `state.market.contracts`.
- No pre-flight buyback quote tool (Stage 1); `settlementCents` on the closed contract is informational only, since cash was already posted.

## How to fix

- Remove the `cancelFeeCents` override (`:1036,1043`) and always use `htaShortfallCancellationFeeCentsPerBu() * remaining`; add a test asserting a 10 bu cancel always carries the 125¢ default fee.
- If voluntary cancellation should affect standing, call `recordDefaultReputation` and decrement `counterpartyStanding` in the cancel handler (reusing the shortfall path at `marketing-contracts.ts:861-901`), or introduce a distinct `cancelled` status and document that it is standing-free.
- Add a `quote_contract_cancel` read tool returning `contractCancelOutcome` at the current spot quote.

## Evidence

Source-verified: `advanced-systems.ts:1000-1003,1013-1024,1036,1039-1044,1052-1093,1094-1099,1108-1131,1716`; `marketing-contracts.ts:40,655-662,861-918,1037-1046`; `input-schema-fallbacks.ts:289,369`. Runtime dispatcher probe unavailable (see folder README / F-08).
