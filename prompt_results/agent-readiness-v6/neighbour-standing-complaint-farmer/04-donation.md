# Stage 4 - Donation

The food-bank outlet resolves one real lot, enforces counterparty/authority/
phase/cap gates, writes a replay-keyed receipt plus a bounded standing gain, and
books no NAV credit for the donated portion. The standing gain is lifetime-capped
per neighbour rather than per year.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `donate` (`neighbourId`/`recipient`, `product`, `quantity`, `lotId`, `amountCents`, `actingAs`/`operator`) | `communityToolEntries` order 90, phase `M/A/E` | `donate` invoke | Product: `resolveDonationLot`, preconditions, safety gate, inventory drawdown, `commitDonation`; cash: charity posting | `communityComplaintsNight` resets intake in the Night opener | `FoodBankIntakeState {dailyCapUnits, remainingUnits, reset stamps, donationStandingPoints, donations}` | Report shows `standing`, `pricedStanding`, `donatedPoints`, `band`, `complaints` | Product gift posts no cash and no NAV credit; cash gift posts to `charity` | `src/farmbench/tools/registry/community.ts:1380-1520` | source-verified |
| Lot authority | Same | Same | Same | `resolveDonationLot` uses an explicit id verbatim, else the first lot that already passes the donation gate, else the first product lot | - | Resolved from `state.inventory` | - | - | `src/farmbench/engine/community.ts#resolveDonationLot` | source-verified |
| Counterparty authority | Same | Same | `donationPreconditions` | Catalog kind allow-list (`food_bank`, `town`), town 5 km limit, explicit owner/supervisor `actingAs`, intake phase window | - | `DONATION_COUNTERPARTY_KINDS` from neighbour kind, never a caller label | Rejections name `get_community`/`delegate_work_order`/`end_phase` | - | `src/farmbench/tools/registry/community.ts:269-333`; `src/farmbench/engine/community.ts#counterpartyKindForNeighbour` | source-verified |
| Replay guard | Same | Same | Same | `transferId = donation-<year>-<day>-<neighbour>-<sourceId>`; a receipt with the same id is `DUPLICATE_DONATION` before any mutation | - | `donations[]` receipts persist across intake resets | - | - | `src/farmbench/engine/community.ts#deriveDonationTransferId`; `src/farmbench/tools/registry/community.ts:322-331` | source-verified |
| Bounded standing | Same | Same | `commitDonation` | `appliedGain = min(gain, max(0, 100 - donatedPoints))`; receipt and standing written in one transition | - | `donationStandingPoints` capped at 100 per neighbour for the run (kept across year reset) | - | Donated standing neutralized in NAV (`pricedStandingPoints`, `environmentalQualityBreakdown`) | `src/farmbench/tools/registry/community.ts:342-395`; `src/farmbench/engine/community.ts#pricedStandingPoints` | source-verified |
| Capacity | Same | Same | Same | Daily cap 1,000 units, restored each Night; `INTAKE_CAPACITY_EXCEEDED` names `end_day` | `resetFoodBankIntake` | `assertFoodBankIntake` pins the cap and bounds receipts | - | - | `src/farmbench/engine/community.ts#resetFoodBankIntake` | source-verified |

## Walk decision

- `resolveDonationLot` retires one lot once and changes standing without minting
  cash: **present**.
- Duplicate donations cannot mint credit: **present** via the transfer-id receipt
  and the 100-point lifetime cap.
- Fully functional: **partially** - the transfer-id receipt and NAV neutralizer
  are sound, but the standing gain is capped for the whole run (not per season)
  by `donationStandingPoints` max 100, so a second season starts from persisted
  standing but cannot earn further donation standing. The cap is a deliberate
  anti-farm bound; recorded as an observation, not a defect.
