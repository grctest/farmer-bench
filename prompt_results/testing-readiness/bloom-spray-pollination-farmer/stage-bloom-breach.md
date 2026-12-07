# Stage: bloom-spray breach and pollination factor

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `contractBloomSpray` exported by `src/farmbench/engine/apiary-gates.ts:144`; `pollinationFactor` by `src/farmbench/engine/bees.ts:690`. |
| Reachable | yes | Settlement calls `contractBloomSpray` at `bees.ts:1612`; `canonicalPollinationFactor` (`agronomy-field-weather.ts:8-28`) calls `pollinationFactor`. |
| Executed | source-verified, not re-probed | No dispatcher probe authorized. |
| Effective | yes | Breach flag and fee dock flow into the settled contract record; hive coverage drives the yield factor. |
| Observable/recoverable | yes | `bloomSpray`, `sprayOrderId`, `beekeeperFeeDockShare`, `deliveryBasis` are returned on the settled contract (`bees.ts:1683-1725`). |
| Settled/durable | yes | Settled contracts persist on `apiaryContracts` (`bees.ts:1734-1738`). |
| Repeatable/economical | yes | Breach is re-derived each settlement from work orders; forage/coverage scale the fee. |

## Per-stage trace

- Tool/schema: pollination contracts are accepted through the apiary contract
  tool (`tools/livestock/registry-apiary-contracts.ts`), settled by the apiary
  Night pass in `bees.ts`.
- Registration/availability: no caller label is trusted. `contractBloomSpray`
  scans `state.workOrders` for an `active`/`complete` `spray` order with
  `effectData.kind === 'spray_field'` on the contracted field, applied inside
  the contract year/day window via `lastProgressTick ?? createdTick` through
  `clockAtTick` (`apiary-gates.ts:153-171`). This matches
  [[livestock#Apiary#Shared apiary gates]] (`lat.md/livestock.md:57-60`).
- Handler: settlement computes `sprayEvidence`, `bloomSprayBreach`,
  `bloomSpray` (breach AND flowering field) and `sprayOrderId`
  (`bees.ts:1609-1621`).
- Engine mutation: `beekeeperFallout` returns `feeDockShare = 0.25` and a
  12-point standing hit when hives are adjacent, sprayed at bloom and not
  coordinated (`apiary-quality.ts:1009-1026`). `feeFactor` multiplies by
  `(1 - fallout.feeDockShare)` (`bees.ts:1644-1648`).
- Pollination factor: `pollinationFactor` takes `effectiveHives`, `acres`,
  crop sensitivity and forage weather. With no hives it returns the floor
  `1 - 0.15 * sensitivity`, never a bonus from a contract flag
  (`bees.ts:690-715`). Contract presence is not an input.
- Scheduler/Night caller: apiary Night settlement in `bees.ts`.
- Persisted state/invariants: settled contract carries `fulfilledColonies`,
  `feeFactor`, `beekeeperFeeDockShare`, `bloomSpray` and `sprayOrderId`
  (`bees.ts:1694-1715`).
- Observation/alert: `deliveryBasis` reports `bloom spray on (order)` and the
  booking-only note reports the deposit (`bees.ts:1683-1720`).
- Ledger/NAV: pollination revenue posts to `custom_work`/`cash`
  (`bees.ts:1739-1757`).
- Source symbol file:line: `apiary-gates.ts:144-175`; `bees.ts:690-715`,
  `1609-1727`; `apiary-quality.ts:1009-1026`.
- Evidence class: source-verified.

## Conclusion

A bloom spray with live delivered colonies docks the fee by 25% and records
the breach; a spray with no delivered colony still records `bloomSpray` and
pays only the booking share. The yield factor is driven by real hives, not by
the contract. Fully functional.
