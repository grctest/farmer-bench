# Stage 1 — Contract

**Verdict:** Fully functional. The pollination contract exposes a bloom window and required hive count, reserves colonies once, and charges a catalog-derived booking fee.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Accepted-window colony set | `src/farmbench/engine/bees.ts#activePollinationContractColonyIds:640` | source-verified | pass |
| Reservation check | `bees.ts#isColonyReservedForPollination:659` | source-verified | pass |
| Booking fee when no delivery | `bees.ts:1543-1547` (`POLLINATION_BOOKING_FEE_SHARE`) | source-verified | pass |
| Booking-fee catalog | `src/farmbench/engine/apiary-booking-fee.ts` | source-verified | pass |

## Complete trace

- **Exposed:** apiary contract tools are provider-visible with action/alias schemas (`tools/livestock` apiary entries).
- **Reachable:** requires an accepted contract in the shared seed year and a live colony; no caller-forged fee.
- **Executed:** reservation is derived from persisted `state.apiaryContracts`; fee settles at booking or delivery exactly once.
- **Effective:** the contract reserves colonies and creates a fee/cost in the apiary enterprise.
- **Observable/recoverable:** `get_apiary_status`/alerts disclose window and required hives; enabling tools named.
- **Settled/durable:** one settlement per contract, recorded with delivery basis.
- **Repeatable/economical:** second season needs a fresh contract; no free reuse.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `contractBloomSpray`, `rentedHivesForField`, `harvestBlock`, `settledValueFactor`, `computeNav`. Historical stage analysis above is retained.
