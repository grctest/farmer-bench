# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

Runtime status: **not re-probed** (see `07-probe.md`, `verification.md`).

## What the source shows

- Cash: the specialty outlet posts `payableCents` to `cash`/`crop_sales`
  (`src/farmbench/tools/registry/markets-specialty.ts:1789-1822`); the elevator
  outlet prices the malting figure into the ticket it settles
  (`src/farmbench/tools/registry/logistics.ts:1804-1840`).
- Inventory: the specialty path consumes the sold quantity before posting
  (`markets-specialty.ts:1565-1569`, `1614-1618`).
- NAV: no direct write; it moves only through cash and lot values.
- Receivables: none in the malting paths (cash settlement).
- Buyer standing: no malting-specific standing write; the specialty path only
  touches processor slot counters (`markets-specialty.ts:1681-1710`,
  `1835-1857`).

## What is broken or missing

- **The premium/discount is not verifiable from the receipt.** As recorded in
  `04-settlement.md`, the response reports the commodity `amount` as
  `settlementCents` (`markets-specialty.ts:1575`) while the cash posted is
  `maltingSettlementCents` (`:1562`).
- **No once-key settlement across lots.** `settledLotIds` blocks the same lot
  twice (`:1039-1045`, `:1884-1903`) but a contract with no `committedQuantity`
  can settle unlimited different lots - no quantity accounting beyond the 12
  contract cap.
- **No malting standing consequence.** A missed malting delivery changes no
  buyer standing (the terms trap text at `specialty-contracts.ts:742` describes
  residue/sprout/Fusarium rejection, not standing; the ethanol row's standing
  claim at `:887` is unimplemented).
- **Storage decay and the claim disagree** (see `05-claim-status.md`), so the
  year-end outcome can be a premium paid on grain that the shared refusal grades
  as feed.

## How to fix

1. Return and reconcile the posted figure (`settlementCents` =
  `maltingSettlementCents`) with `payableCents`.
2. Track delivered quantity per contract and close it when committed quantity
   is met.
3. Apply a standing delta for late or missed malting deliveries.
4. Recompute the claim from current lot state at settlement.
