# Stage 7 — Settlement, NAV and failure modes (warehouse receipt)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| One sale settles | Released lot sells through the normal spot/elevator path; `sellSpotLot` removes inventory once and posts once | Pass |
| Lot leaves inventory once | Inventory mutation is in the same settlement state | Pass |
| NAV counts once | `computeNav` inventory bucket includes the lot; after sale it is cash | Pass |
| Insufficient cash | Payoff rejects with shortfall | Pass |
| Ineligible lot | `INELIGIBLE_COLLATERAL` with enabling tool | Pass |
| Duplicate pledge | Idempotent, no second headroom | Pass |
| Blocked sale | Lien guard with enabling tool | Pass |
| Duplicate settlement | Settlement paths decrement inventory, so a replay finds no lot | Pass |

Trace: `src/farmbench/tools/registry/markets-tool-sell-spot.ts`; `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

No finding beyond WR-A (non-grain receipt) and WR-C (key matching).
