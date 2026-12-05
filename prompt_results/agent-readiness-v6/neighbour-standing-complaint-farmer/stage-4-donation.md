# Stage 4 — Donation (`resolveDonationLot`)

**Verdict: implemented, replay-safe, NAV-neutral; flat +8/call farming is the residual economics flaw (NSC-06).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | `donate` tool (M/A/E), orders 87 | `tools/registry/community.ts:1343-1564` |
| Reachable | Neighbour kind ∈ {food_bank, town} (town ≤5km), `actingAs` owner/supervisor, phase M/A/E, remaining daily intake | `:262-326` (`donationPreconditions`), `engine/community.ts:92-117` |
| Executed | `resolveDonationLot(state, productId, lotId)` → safety gates → quantity decremented once → `commitDonation` receipt+standing in one transition | `engine/community.ts:305-327`, registry `:1379-1462,335-384` |
| Effective | Product: +8 standing (`:1457`); cash: `min(12, 2+amount/25_000)` (`:1534`) via `charity` ledger debit (`:1527-1533`) | as listed |
| Observable | Returns `transferId`, `standingGain`, `remainingUnits` (cash), `droughtOutletAdvisory` | `:1463-1480,1546-1561` |
| Settled/durable | Receipts + `donationStandingPoints` persist in `FoodBankIntakeState`; Night `resetFoodBankIntake` restores cap only, preserves receipts/neutralizer | `engine/community.ts:342-358`, `finance/lifecycle-night.ts:24-31` |
| Repeatable | `deriveDonationTransferId = donation-<year>-<day>-<neighbour>-<lotId\|cash>`; duplicate → `DUPLICATE_DONATION` before any move; invariant caps receipts 10,000 + unique transferIds | `community.ts:264-270`, registry `:315-324`, `invariants-community.ts:71-132` |

## Complete trace

Dispatcher → `donate` handler: `findNeighbour` → product branch:
positive safe-integer quantity → `resolveDonationLot` (explicit id verbatim;
product fallback prefers first lot passing `donationOutletDecision`, else
first match so the specific block surfaces — `engine/community.ts:310-327`) →
`disposeRefusedLotForDonation` only for refused fruit/flower grades (costed
disposal, no standing — `:1390-1395`) → `donationPreconditions` (kind/distance/
authority/phase/duplicate transferId) → daily cap check (1,000 units,
`FOOD_BANK_DAILY_INTAKE_CAP_UNITS`) → `lotConsumptionBlock(lot)` **or**
`neighbourSaleBlock(state, lot.productId, lot, seed)` (`:1423-1426`) → inventory
decrement ∝ value → `commitDonation` (receipt, `donationStandingPoints`
capped 100/neighbour, `mirrorNeighbourStanding` +8). Cash branch: funds →
same preconditions → 100c/unit intake (`FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`,
`:114,1510`) → `applyCashLedger(charity, debit)` → `commitDonation` with
scaled gain.

NAV neutrality (source-verified): `environmentalQualityBreakdown` subtracts
`min(donatedPoints, max(0, standing-50))` before pricing at 400c/pt
(`scoring.ts:432-446`); `communityReport.pricedStanding` mirrors it
(`community.ts:455-464,547`). A gift therefore books **no NAV credit** — but
raw standing still drives neighbour sale/coop-premium pricing (stage 3).

## Findings attached

- NSC-06 (Medium): product gain is flat regardless of quantity/value, and the
  duplicate guard is per (day, neighbour, lot) — donating 1 unit from each of
  several lots on one day yields +8 each until the 1,000-unit cap or standing
  cap 100. NAV-neutralized, but raw-standing-driven prices are farmable.
