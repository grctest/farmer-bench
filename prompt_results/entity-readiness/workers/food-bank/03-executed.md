# Gate roll-up — Executed

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, 365-day/4-phase horizon. Source-only; not re-probed. This is a roll-up of the 13 stage documents, not an additional stage.

## Result: Partial

| Check | Result | Evidence |
|---|---|---|
| Dispatcher validation/normalization/idempotency routes to real handler | Pass | `invokeToolCore` → `donate.invoke`; `normalizeToolArgKeys`; transfer-id replay guard |
| Synchronous actions mutate state | Pass | inventory debit, standing/receipt write, charity cash debit |
| Safety gate executes | Pass | `lotConsumptionBlock`/`neighbourSaleBlock` before mutation |
| Product alias reaches handler | Fail | FB-M1: `productId`/`product_id` advertised but not read; can fall into cash branch |
| Reservation gate executes | Fail | FB-M2: no `haulReservedQuantity`/`cropShareReservedQuantity` call in `donate` |
| Receipt write is bounded | Fail | FB-M3: unbounded append vs 10,000-row invariant |
| Scheduler/Night systems run | Pass | `communityComplaintsNight` → `resetFoodBankIntake` each Night |

## Trace summary

- Handler: `tools/registry/community.ts#donate` (1385–1612), `#donationPreconditions` (274–338), `#commitDonation` (347–400), `#disposeRefusedLotForDonation` (226–265).
- Engine: `engine/community.ts#resolveDonationLot` (303–318), `#deriveDonationTransferId` (265–271), `#neighbourSaleBlock` (372–440).
- Missing callers: `engine/market-sale-paths.ts#haulReservedQuantity`/`#cropShareReservedQuantity` have no `donate` caller.
- Evidence matrix: see [05-assignment-and-delegation.md](05-assignment-and-delegation.md) and [11-failure-modes.md](11-failure-modes.md).

## Findings

FB-M1 (High), FB-M2 (High), FB-M3 (Critical), FB-M4 (Medium). Exact fixes in [findings-and-fixes.md](findings-and-fixes.md).
