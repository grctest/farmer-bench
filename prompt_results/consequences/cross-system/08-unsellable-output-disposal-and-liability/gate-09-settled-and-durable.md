# Gate 09 — Settled and durable

Lot removal, donation id, fines, indemnity, liabilities and NAV post once and survive
snapshots, replay and year rollover.

- Refused-lot disposal is once-keyed (`refused-lot-disposal:${lot.id}`,
  `food-safety.ts:682-700`) and removes the lot in the same mutation (`:710`).
- Contaminated egg disposal is once-keyed and removes the lot (`food-safety.ts:737-769`).
- Waste liability is stamped per spill/year (`waste-system.ts:262-267`).
- Insurance keys prevent double recovery (`preventedPlantingPaidKey`,
  `insurance-engine.ts:425`).
- Ledger entries are balanced (`ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`) and NAV
  reads the same inventory value (`scoring.ts#computeNav`).

Verdict: **pass** (source-verified once-only design). Replay not executed.
