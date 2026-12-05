# 03 — Fee authority

Stage question: is `calibratedPollinationFeeCentsPerHive` the live price, immune
to caller and channel-gate override? **Yes for the quoted fee; the deposit gate
inverts cash logic (F100-05).**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Calibrated band | `CALIBRATED_APIARY.pollinationContractCentsPerHive = {min:6500, max:9000}`; midpoint helper rounds `(min+max)/2` = 7,750 (`calibrated-livestock.ts:365-376,409-416`) | source-verified |
| Offer price | `feeCentsPerHive = max(1, round(midpoint × bidFactor))`, `bidFactor` seeded `0.9+uniform(seed,'apiary',year,'pollination-bid',0)×0.2` ∈ [0.9,1.1] ⇒ 6,975–8,525 (`registry-apiary-contracts.ts:178-185`) | source-verified |
| Caller immunity | Handler never reads a caller fee key; accept recomputes offers and takes `offer.feeCentsPerHive` (`:329-331,456`). No `feeCentsPerHive` read exists in the contracts handler (grep-verified) | source-verified |
| Deposit | `feeDepositCents = round(fee × colonies × POLLINATION_BOOKING_FEE_SHARE)` (0.25, `apiary-booking-fee.ts` per lat.md/livestock.md:67), posted debit `cash` / credit `custom_work`, cash synced from ledger (`:438-450,490-521`) | source-verified |
| Settlement | Night: delivery pays `fee × fulfilled × feeFactor` minus deposit already posted; rent-out branch posts debit cash / credit custom_work, cash synced (`bees.ts:1641-1679,1736-1753,1860-1866`) | source-verified |
| Recorded provenance | Settled contract stamps `calibratedFeeBandCentsPerHive` and `calibratedFeeMidpointCentsPerHive` (`bees.ts:1701-1704`) | source-verified |

## Trace

Offer generation (calibrated midpoint × seeded bid) → accept stores that fee →
25% deposit ledger posting at signing → Night settlement recomputes from the
stored per-hive fee (never caller input) → remainder posted once. F100-01
(revenue direction) is resolved exactly as the prompt note claims.

## Gaps

- **Deposit gate inversion (F100-05, Medium):** accept refuses with
  `INSUFFICIENT_FUNDS` when `cashCents < feeDepositCents` (`:441-450`), yet the
  deposit posting *increases* cash. A cash-poor apiary cannot accept a contract
  that would pay it. The gate treats an inflow as an outflow.
- Caller fee keys passed to `manage_bees` are silently unused (not echoed in
  `ignoredArgs` by this handler); closed-schema rejection depends on the
  generated key table (committed-artifact only, see stage 01).
