# Stage 5 — Settlement

The fruit lot is supposed to grade and settle once at the state-derived value, the apiary fee pays once, and NAV holds both enterprises without a double credit.

Verdict: **Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Executed | Contract settles only at `contract.endDay` in the `night` phase (`bees.ts:1565-1572`); status moves to `settled` (`bees.ts:1694-1699`). | source-verified |
| Once-only | `feePosted`/`depositAppliedCents` prevent re-charging the deposit (`bees.ts:1650-1657`); settled sessions are not re-processed by the `status !== 'accepted'` guard (`bees.ts:1565-1572`). | source-verified |
| Effective | `settlementCents` is derived from engine fields (`feeCentsPerHive`, `fulfilledColonies`, `feeFactor`) not caller input (`bees.ts:1658-1667`). | source-verified |
| Ledger | Cost posts `contractor_expense` / cash (`bees.ts:1758-1776`); rent-out revenue posts cash / `custom_work` (`bees.ts:1739-1757`). | source-verified |
| NAV | Single valuation authority `src/farmbench/engine/scoring.ts#computeNav`; graded lots and apiary assets are separate lot/enterprise entries. | source-verified (single authority per current implementation notes) |
| Observable | `deliveryBasis` and `settlementNote` describe delivery vs booking-only (`bees.ts:1683-1725`). | source-verified |

## Trace

- Tool/action: automatic at Night; no agent call.
- Engine mutation: contract settlement record.
- Scheduler/Night: apiary Night system.
- Persisted state/invariants: contract settlement fields; invariants validate contract shapes.
- Observation/alert: settlement notes.
- Ledger/NAV: as above.
- Source symbols: `bees.ts` settlement block, `scoring.ts#computeNav`.
- Evidence class: source-verified; runtime not re-probed (no dispatcher probe authorized).
