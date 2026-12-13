# Stage 12 - Economics, invariants and repeatability

Stage verdict: **Not verifiable** economically; **Partially functional** technically.

No fixed-seed 365-day relationship run was performed.

## Technical support

| Seam | Invariant |
|---|---|
| Neighbours | Standing clamped 0..100 by `clampStanding`; unique ids by the catalog loader (catalog/community.ts:34-66); complaints bounded by catalog kinds. |
| Equipment loans | [[src/farmbench/engine/state/invariants-community.ts#assertCommunityEquipmentLoans]] keeps `onLoanTo` consistent with exactly one open loan (138-190). |
| Food-bank intake | [[src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake]] checks the daily cap, unique transfer ids and the standing neutralizer. |
| Reputation | Adjustments are bounded and validated in advanced-systems invariants. |
| Hub | [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] on Night close and snapshot reads. |
| Ledger / NAV | [[src/farmbench/engine/ledger.ts#postLedgerEntry]] balances; donated value is neutralized in NAV (donation receipt). |
| Durability | `state.neighbours` standing/complaints and `state.reputation.counterparties` persist across the year boundary (stamps are absolute-day aware). |

## Economics (not a run)

Trade margin is bounded to +/-5% by standing; complaints cost more standing than trades can earn; the equipment share fee is capped (`COMMUNITY_EQUIPMENT_SHARE_FEE_CEILING_CENTS`). No reference/scripted profit was used, so relationship profitability is neither confirmed nor refuted.

## Repeatability

Standing, complaint history and NPC arena carry into a second season by construction. Source-verified, not run.
