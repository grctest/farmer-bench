# Stage 1 — Contract

The pollination contract is supposed to expose its bloom window and required hive count, reserve colonies once, and charge the documented booking fee.

Verdict: **Partially functional** (source-verified; runtime not re-probed). Original verdict -> enhanced verdict: Fully functional -> Partially functional (NEW-01).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | Pollination offers are built by `pollinationOffers` in `src/farmbench/tools/livestock/registry-apiary-contracts.ts:69`; registry entry is the apiary contract tool in the same file. | source-verified |
| Exposed | Offer carries `startDay`, `endDay`, `maxHives`, `feeCentsPerHive`, `requiredHives`, `fieldId`, `cropId`, `settlementRisk` (`registry-apiary-contracts.ts:24-37`). | source-verified |
| Reachable | Offers require a field stand with `pollinationSensitivity(stand.cropId) > 0` (`registry-apiary-contracts.ts:87`); bloom window is GDD-derived from the stand (`:88-122`). | source-verified |
| Executed | Acceptance posts the documented booking-fee share via `POLLINATION_BOOKING_FEE_SHARE` and `postLedgerEntry` (`registry-apiary-contracts.ts:7,12`). | source-verified |
| Effective | Reserved colonies are identified by `activePollinationContractColonyIds` over accepted contracts in the year/day window (`src/farmbench/engine/bees.ts:751-767`); `isColonyReservedForPollination` keeps them out of the farm-wide pool (`bees.ts:770-780`). | source-verified |
| Settled | Contract settles at Night: `contract.endDay` + `phase === 'night'` gate (`bees.ts:1565-1572`); deposit applied exactly once via `feePosted`/`depositAppliedCents` (`bees.ts:1650-1657`). | source-verified |

## Trace

- Tool/schema: apiary pollination contract tool, offer fields `registry-apiary-contracts.ts:24-37`.
- Registration/availability: `registry-apiary-contracts.ts:69-130` (crop-bloom-timed offers, observation-only flag when the window has started).
- Handler: `registry-apiary-contracts.ts` accept path; posts deposit with `postLedgerEntry`.
- Engine mutation: `apiaryContracts` entries with `status: 'accepted'`, `colonyIds`, `feeCentsPerHive`, `feePosted`.
- Scheduler/Night caller: `bees.ts:1562-1738` settlement block inside the apiary Night system.
- Persisted state/invariants: contract ids and colony reservations; reserved colonies excluded from `effectiveHives` (`bees.ts:783-797`).
- Observation/alert: apiary alerts via `apiaryAlert`/notices (`bees.ts:833-839`).
- Ledger/NAV: deposit posted; apiary enterprise value counted by `computeNav`.

## Enhancement pass (NEW-01)

`cancel_contract` removes the contract and its seams without reversing the
posted 25% deposit and reports `feePolicy: 'none'`
(`registry-apiary-contracts.ts:265-317`). Since the contract is deleted, the
same-offer duplicate guard (`:424-437`) and the one-contract-per-year guard
(`:352-363`) no longer block a re-accept, so accept -> cancel -> accept repeats
the deposit (`:438-440,490-509`). The deposit is an advance netted at settlement
(`bees.ts:1650-1657`), so each cycle mints unearned cash/revenue. Shares the
canonical F100-03 root cause; fix once in the shared handler.
