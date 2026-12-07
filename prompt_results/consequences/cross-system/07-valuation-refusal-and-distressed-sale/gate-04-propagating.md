# Gate 04 — Propagating

A refusal reaches sibling lots, the herd, other buyers, processor capacity, elevator tickets,
collateral headroom and NAV through actual callers.

- Buyer standing is one authority shared by spot, direct, elevator, forward, auction, custom,
  co-op and finished-good outlets (`buyer-standing.ts:1-8`); a suspension prices every outlet.
- Processor slots are ledger-keyed (`livestock-processing.ts#processorSlotLedgerKey`).
- Elevator tickets derive from settlement state (`elevator.ts:1252`).
- Collateral uses `borrowingBaseCents`/`eligibleCollateralCents` (`lender.ts`).
- NAV reads forced-liquidation value (`scoring.ts#forcedLiquidationNav`).

Verdict: **pass** (source-verified coupling). Cross-entity runtime not probed.
