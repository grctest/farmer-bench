# 05 — Recurrence & invariants

Stage question: do `assertApiaryContracts` and fresh offers hold through tick
and year boundary, one contract per year, no double credit? **Settlement posts
once per contract, but colony removal after settlement breaks the invariant
(F100-04, High), and cancellation leaves no year tombstone (F100-03).**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Night settlement guard | Apiary tick settles an `accepted` contract only at `phase==='night'`, `day >= endDay`, matching year; then marks `status:'settled'` (`bees.ts:1561-1569,1691-1696`). Settled contracts are never re-settled (status filter) | source-verified |
| Deposit offset | `depositAppliedCents` recomputed from stored fee × contracted × 0.25; Night posts only `settlement − deposit` (`bees.ts:1647-1672`) — no double credit for delivered contracts | source-verified |
| Offer recurrence | Offer year bumps past any existing contract for that year (`registry-apiary-contracts.ts:158-162`); a second same-year accept with a posted deposit id hits `DUPLICATE_YEAR` (`:424-437`) | source-verified |
| Invariant hub | `assertStateInvariants` calls `assertApiaryContracts` (`invariants.ts:156`); it validates ids, days, accepted-before-start, colony uniqueness/existence, settled recompute, and accepted-colony overlap (`invariants-livestock.ts:514-615`) | source-verified |
| Year boundary | Winter loss on day-365 night removes dead colonies from `apiary` and prunes seams (`bees.ts:1477-1537,1829-1835`), but does **not** touch `apiaryContracts` | source-verified |
| Colony removal paths | `disposeColony`/`sellHiveColony` filter the colony from `apiary` (`bees.ts:1930-1935,1996-1999`) without touching contracts | source-verified |

## The break (F100-04)

`assertApiaryContracts` requires **every** contract's colonies — including
already-settled ones — to still exist in `state.apiary` (`:548-558`). After
winter loss (25–35% expected, day-365 night) or a later dispose/sell, a settled
contract referencing the removed colony makes the next invariant pass throw
`TypeError`, i.e. a harness fault on an otherwise finished contract. Booking-fee
recompute also depends on the historical `colonyIds.length` (`:572-576`), so
deleting ids is not a safe fix; the existence check must be status-scoped.

## One-per-year, honestly

Within a live accept flow, offers + `DUPLICATE_YEAR` enforce one deposited
contract per offer-year. But the invariant itself does **not** enforce
one-contract-per-year (only colony overlap), and cancellation deletes the only
record that made the year "taken" — hence F100-03. A next-year offer can also
be accepted while a current-year contract is still accepted, reserving the
same colonies for two different years (overlap check is window-scoped), which
is defensible forward booking but is not the prompt's strict one-per-year rule.
