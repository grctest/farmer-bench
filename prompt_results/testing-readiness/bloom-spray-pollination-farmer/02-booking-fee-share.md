# Booking fee share

## Scope

`POLLINATION_BOOKING_FEE_SHARE` must pay only the documented fraction (0.25) of
the contracted fee before any colony is delivered. Sources:
`lat.md/livestock.md#Pollination booking-fee fallback`,
`src/farmbench/engine/apiary-booking-fee.ts`.

## What the docs say

- `POLLINATION_BOOKING_FEE_SHARE = 0.25`
  (`src/farmbench/engine/apiary-booking-fee.ts:4`).
- Acceptance posts a booking deposit equal to
  `round(feeCentsPerHive × colonyIds.length × 0.25)` under a once-key.
- A settlement with zero fulfilled colonies is `settlementKind:'booking'` and
  `settlementCents = round(fee × colonyIds.length × 0.25)`; delivery contracts
  use the full fee factor.
- The apiary invariant
  (`src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`)
  recomputes `settlementCents` from `settlementKind`, `fulfilledColonies` and
  `feeFactor`.

## Runtime probe (seed `1`)

| Probe | Observed |
|---|---|
| Zero-delivery contract (1 colony, no seam/overlap), legacy `rent-out` + foreign field | `settlementKind:'booking'`, `settlementCents:1814`, `feeFactor:0`, cash delta `1814` |
| `round(7257 × 1 × 0.25)` | `1814` — matches exactly |
| `honey` delivery with `fulfilledColonies > 0` | `settlementKind:'delivery'`, full factor applied |

## Reachability note (observation, not a code defect)

The public `manage_bees` offer/accept path only creates `direction:'internal'`
contracts: `accept_contract` requires the bound field to exist in
`state.fields` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts`),
and `pollinationContractIsInternal` then returns true, so `feeDepositCents = 0`
and the settled contract posts no cash (`nightPayableCents = 0` in
`src/farmbench/engine/bees.ts:1957`). This matches the published "the farm is the
beekeeper" model (`lat.md/livestock.md#Pollination booking-fee fallback`) but
means an agent in a fresh run cannot observe a paid booking fee; the share is
only exercised through `settlementCents` (and through legacy/foreign-field
contracts).

## Verdict

**Pass** for the arithmetic and for the invariant re-derivation; the "pay only
the fraction" cash path exists for legacy rent-out contracts. Record the
internal-only reachability as an observation, not a failure.
