# Path: booking fee share

Scope: whether only the documented fraction is paid before delivery. Docs:
`lat.md/enterprise-economics.md#Apiary quality`,
`lat.md/livestock.md#Apiary#Pollination booking-fee fallback`.

## Authority

- `POLLINATION_BOOKING_FEE_SHARE = 0.25`
  (`src/farmbench/engine/apiary-booking-fee.ts:4`), re-exported from
  `src/farmbench/engine/bees.ts:473`.
- Acceptance posts the deposit at
  `feeCentsPerHive * colonyIds.length * share`
  (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:468`).
- At settlement, zero delivered colonies pays exactly
  `round(feeCentsPerHive * colonyIds.length * share)`
  (`src/farmbench/engine/bees.ts:1762-1771`), and the posted deposit is
  subtracted (`nightPayableCents = max(0, settlement - depositAppliedCents)`,
  `:1753-1780`).
- The once-keys (`pollinationDepositOnceKey`, `pollinationSettlementOnceKey`)
  prevent a second post or refund (`lat.md/livestock.md#Apiary`; usage at
  `bees.ts:1860-1880`).

## Invariant

`assertApiaryContracts` pins a booking settlement to exactly the 25% share
(`src/farmbench/engine/state/invariants-livestock.ts:612-624`) and rejects
settlement data on an accepted contract (`:602-611`).

## Assessment

PASS for objective 2: no delivered colony means only the documented quarter
share, and the invariant will reject any other booking amount. This also means a
bloom-spray breach cannot reduce the booking share without changing the
invariant (see `bloom-breach.md` F2).

Runtime behaviour not re-probed.
