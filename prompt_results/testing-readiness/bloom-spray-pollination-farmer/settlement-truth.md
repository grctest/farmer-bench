# Path: settlement truth

Scope: whether the contract payable is recomputed from persisted breach,
delivery and grade state rather than a caller claim. Docs:
`lat.md/marketing-channels.md#Specialty contracts`,
`lat.md/livestock.md#Apiary`.

## Recompute at Night

`createApiarySystem` recomputes each accepted contract at
`completedClock.day >= contract.endDay` on the Night phase
(`src/farmbench/engine/bees.ts:1665-1673`):

- delivered colonies are derived from live apiary entries, a field seam, a
  non-failed stand, pollination sensitivity and flowering
  (`:1674-1699`),
- coverage is `fulfilled / requiredHives` (`:1738-1741`),
- the risk factor comes from the persisted `settlementRisk` string
  (`:1742-1744`, `pollinationSettlementRiskFactor`),
- fee factor and settlement are engine-computed (`:1745-1771`),
- the deposit already posted is read from the ledger (`pollinationDepositPostedCents`,
  `:1751-1761`),
- the settlement posts once under `pollinationSettlementOnceKey`
  (`:1858-1885`).

## Invariant re-derivation

`assertApiaryContracts` (`src/farmbench/engine/state/invariants-livestock.ts:553`)
requires:

- accepted contracts to name live colonies and carry no settlement data
  (`:590-611`),
- settled contracts' `settlementCents` to equal
  `feeCentsPerHive * colonyIds.length * POLLINATION_BOOKING_FEE_SHARE` for a
  booking, or `feeCentsPerHive * fulfilledColonies * feeFactor` for a delivery
  (`:612-638`),
- fulfilled colonies to be non-negative safe integers no greater than the
  contracted colony count (`:629-632`).

Caller-supplied settlement fields therefore cannot survive the phase-boundary
check, and the honey lot grade is a persisted lot field, not a sale argument
(`effectiveGradeForLot` at `src/farmbench/tools/registry/markets.ts:802`).

## Assessment

PASS for objective 5 structurally. The inputs it recomputes from are where the
gaps live: the bloom breach does not enter the booking branch (F2), the dock is
gated on point-in-time flowering (F3), and the storage action can raise a lot's
grade (F1).

Runtime behaviour not re-probed.
