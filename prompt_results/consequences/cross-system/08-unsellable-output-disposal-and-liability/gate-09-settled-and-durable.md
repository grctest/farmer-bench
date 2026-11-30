# Gate 09 — Settled and durable

Gate 9 requires that lot removal, donation id, fines, indemnity, liabilities and NAV post once and survive replay and rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Removal2 | Lot removal and head removal post once | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| Donation once | Transfer ids make gifts replay-safe | `src/farmbench/engine/community.ts#deriveDonationTransferId` |
| Cap assert2 | Intake cap assertion prevents over-gifting | `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake` |
| Fines once | Duty, spill and notice fines post once | `src/farmbench/engine/waste-system.ts#chargeWasteDuty` |
| Uncovered once | Uncovered obligations post once | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Indemnity once | Indemnity posts once per claim key | `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` |
| Ledger3 | Ledger balances with no double-post | `src/farmbench/engine/ledger.ts#assertLedgerBalanced` |
| NAV4 | NAV and forced NAV read the same liability truth | `src/farmbench/engine/scoring.ts#computeNav` |
| Bankruptcy2 | Bankruptcy reason classifies terminal liability | `src/farmbench/engine/scoring.ts#bankruptcyReason` |
| Hash3 | State hash detects settlement divergence | `src/farmbench/engine/facade.ts#stateHash` |

Verdict: Pass

Evidence class: source-verified
