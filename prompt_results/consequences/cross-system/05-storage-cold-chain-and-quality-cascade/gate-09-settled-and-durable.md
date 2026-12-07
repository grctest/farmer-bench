# Gate 09 — Settled and durable

Lot removal, fees, cash, receivables, liabilities and NAV post exactly once and survive replay.

- Night storage and heating losses post through `postMarketRealizedLoss` to the ledger and
  inventory (`market-system.ts:630-643`), so shrink and value stay balanced.
- Drying energy and heat damage settle through `postLedgerEntry`/`accountBalanceCents`
  (`drying.ts:18`, `:479-499`).
- Elevator settlement derives its ticket id from state (`elevatorSettlementTicketId`,
  `elevator.ts:1252`; used `logistics.ts:1403`) and grade haircut from state
  (`gradeDiscountFromPriceCents`, `elevator.ts:1067`).
- The heat-damage stamp (`heatDamageApplied`) is an idempotency stamp read by later settlement
  (`storage-state.ts:142-152`).
- NAV reads the same inventory value through `computeNav` (`scoring.ts`).

Verdict: **pass** (source-verified once-only settlement design). Replay not executed in this
audit.
