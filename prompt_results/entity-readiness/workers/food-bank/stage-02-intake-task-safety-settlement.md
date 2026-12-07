# Stages 4-7: intake capacity, task review, no-cash settlement, safety

## Evidence matrix

| Stage | Tool | Handler | Mutation | Night | State/invariant | Observation | Source | Evidence |
|---|---|---|---|---|---|---|---|---|
| 4 Capacity | `donate` | `donationPreconditions`; `commitDonation` | `remainingUnits` decremented | `resetFoodBankIntake` | `assertFoodBankIntake` pins cap 1,000 | `INTAKE_CAPACITY_EXCEEDED{remainingUnits,enablingTool}` | `community-state.ts:58-65,99-105`; `invariants-community.ts:71-132`; `lifecycle-night.ts:19-32` | source-verified |
| 5 Task review | `donate` | validates neighbour, lot, quantity, authority | none on reject | n/a | `ORG_OWNER_ID`/`canSupervise` | `NO_AUTHORITY`, `UNKNOWN_NEIGHBOUR`, `INSUFFICIENT_INVENTORY`, `DUPLICATE_DONATION` | `registry/community.ts:262-326,1352-1422` | source-verified |
| 6 No cash | `donate` product | `commitDonation` | inventory reduced, no ledger post | n/a | no cash/receivable; NAV neutralizer | `standingGain` only | `registry/community.ts:1438-1480`; `scoring.ts:424-447` | source-verified |
| 7 Safety | `donate` | `resolveDonationLot`, `lotConsumptionBlock`, `neighbourSaleBlock` | none on reject | n/a | holds/residue/grade/trace | specific code + `enablingTool` | `community.ts:282-326,388-462`; `registry/community.ts:1423-1437` | source-verified |

## Trace

- Capacity is a per-crop-day window of 1,000 units. The handler pre-checks `quantity` (product) or
  `ceil(amount/100)` (cash) against `remainingUnits` and returns `INTAKE_CAPACITY_EXCEEDED` with the
  next window and `enablingTool: end_day` (`registry/community.ts:1408-1422,1509-1526`). Night resets
  only the window, preserving receipt history and standing points (`community.ts:341-357`).
- `assertFoodBankIntake` rejects a negative/over-cap window, a forged standing neutralizer, or two
  receipts with the same transfer id (`invariants-community.ts:71-132`).
- Authority: `actingAs` must be `ORG_OWNER_ID` or a supervisor (`registry/community.ts:295-308`).
- Replay: `transferId` is engine-derived from year/day/neighbour/source, and a persisted receipt
  blocks a repeat even when quantity changes (`community.ts:266-272`; `registry/community.ts:315-324`).
- No-cash boundary: the product branch removes inventory and calls `commitDonation` without any
  `postLedgerEntry` (`registry/community.ts:1438-1480`). Cash donations are the separate branch and
  do debit cash / credit `charity` (`registry/community.ts:1527-1544`). Scoring subtracts donated
  points before pricing neighbour standing, so a gift books no NAV credit (`scoring.ts:424-447`).
- Safety: an explicit lot is resolved verbatim, then `lotConsumptionBlock` and the neighbour
  sale gate enforce holds, residue, grade, expiry and traceability; a refusal returns the specific
  code and an `enablingTool` without touching the lot (`registry/community.ts:1423-1437`).
