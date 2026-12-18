# Stage 13 — Donation record durability across ticks

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

A donation produces a persisted non-cash record that survives the next tick and the year boundary; `get_community` reflects the standing gain; `assertStateInvariants` rejects a second standing gain for the same transfer; the 3.1 km south placement makes the food bank a real nearby neighbour; the donation record never appears as a `buildSettlementTicket` receivable.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Pass | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Partial | source-verified — FB-M3 |
| Repeatable and economical | Pass (structure) | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `donate` returns `transferId`, `standingGain`, `lotId`/`amountCents`; `get_community` exposes `donations`, `donationStandingPoints` via `pricedStanding`/`donatedPoints`, `intake`; `get_reputation` exposes the `neighbour:` key.
- **Registration and availability predicate.** Single order-87 community entry; reads phase `'*'`.
- **Handler.** `commitDonation` (`tools/registry/community.ts:347-400`) writes `FoodBankIntakeState` and calls `mirrorNeighbourStanding` in one transition; `deriveDonationTransferId` produces `donation-<year>-<day>-<neighbour>-<sourceId>` (`engine/community.ts:265-271`); `#donationPreconditions` refuses an existing transfer id (`DUPLICATE_DONATION`, 327–336).
- **Engine mutation.** `resetFoodBankIntake` (`community.ts:325-341`) preserves `donations` and `donationStandingPoints` across each Night, restoring only the daily allowance. Year rollover is the same Night reset path, so history spans years.
- **Scheduler/Night caller.** `finance/lifecycle-night.ts#communityComplaintsNight:24` → `finance-system.ts:159` on every Night, including the day-365 boundary.
- **Persisted state and invariants.** `DonationRecord` fields (`community-state.ts:72-82`); `assertFoodBankIntake` rejects duplicate transfer ids, invalid day/year/standing and >10,000 receipts (`invariants-community.ts:100-124, 92`); `assertStateInvariants` runs after commit/tick.
- **Observation/alert.** `get_community` reflects new standing and receipt immediately; `observe-views.ts:2160-2172` shows the last 8 receipts on the observation wall; `communityReport.donations` currently returns the whole array (FB-L3).
- **Ledger/NAV settlement.** `DonationRecord` has no receivable/ticket field; `buildSettlementTicket` is never called by `donate`, so no scale ticket or `crop_sales` line can appear. NAV neutralizes donated points (`scoring.ts:629-653`).
- **Exact source symbols.** `engine/community.ts#deriveDonationTransferId`, `#resetFoodBankIntake`, `#communityReport`, `#communityObservationBlock`; `engine/state/community-state.ts#DonationRecord`, `#FoodBankIntakeState`; `invariants-community.ts#assertFoodBankIntake`; `tools/registry/community.ts#commitDonation`, `#donate`; `engine/elevator.ts#buildSettlementTicket`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Persisted non-cash record survives next tick and year boundary | source-verified | `resetFoodBankIntake` preserves `donations`/points; Night caller each day | Confirmed |
| `get_community` reflects standing gain | source-verified | `#communityReport` neighbours + intake reads | Confirmed |
| Same transfer cannot gain standing twice | source-verified | `deriveDonationTransferId` + `DUPLICATE_DONATION` + invariant uniqueness check | Confirmed |
| 3.1 km south is a real nearby neighbour | committed-artifact | `neighbours.json:62-71`; `createNeighbourState` distance/bearing; town buffer 5 km only for `town` kind | Confirmed |
| Record never becomes a settlement receivable | source-verified | no ticket field; no `buildSettlementTicket` call in `donate` | Confirmed |
| Receipt history cannot overflow the hard bound | source-derived arithmetic | unbounded append vs 10,000 cap | **FB-M3** |

## Findings

FB-M3 (Critical) and FB-L3 (Low) — see [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Partially functional.** Records are durable, replay-safe and non-cash, but their unbounded growth is an agent-reachable invariant crash. Runtime not re-probed.
