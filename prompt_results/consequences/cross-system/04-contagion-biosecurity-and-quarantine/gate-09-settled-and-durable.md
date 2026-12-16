# Gate 9 - Settled and durable

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Ledger/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Once-only: evasion fine (`src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` with `livestockEvasionFineOnceKey`), processor slot (`#processorSlotLedgerKey`), honey deposit/refund/settlement keys (`src/farmbench/engine/apiary-booking-fee.ts#pollinationDepositOnceKey`, `#pollinationDepositRefundOnceKey`, `#pollinationSettlementOnceKey`).
- **Gap F-04-01 (High, repeat)**: the residue hold clears without settlement of a test; the economic consequence (a held load paying zero or a disposal cost) can be avoided by attestation.
- **Gap F-04-02 (Medium, repeat)**: replacement herd avoids quarantine settlement after the marker window.
- No duplicate head removal or slot mint was found.
