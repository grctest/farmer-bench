# Stage 10: Resale, auction and NAV

**Stage verdict: Partially functional** — disposal outlets are fully wired and consistent; the used-purchase NAV signal is materially misleading (SUB-USED-NAV). Evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` |
| Reachable | PASS | `machinery` domain; lien and in-use gates; lease/return distinction |
| Executed | PASS | `machineSaleQuoteCents` / `auctionRealisedGrossCents` → `auctionSettlement` → ledger |
| Effective | PASS | cash, receivables/gain-loss, equipment balance and NAV change; condition/hours drive price |
| Observable and recoverable | PASS | `saleQuoteCents`, `resaleValueCents`, `bookValueCents`, `LEASED_MACHINE`, `NEEDS_RELIST` |
| Settled and durable | PASS | closed listing status, once-keyed posts, no double sale across tick/year |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed; SUB-USED-NAV affects the economics |

## Trace

`resaleValueAtCondition` (`machinery.ts:506`) prices from a stable full-condition basis and condition; `realisticResaleValueCents` (`machinery.ts:580`) adds hours/age depreciation and the 0.25 retained haircut. `machineSaleQuoteCents` is the primary-sale authority; `auctionRealisedGrossCents` (`machinery.ts:1954`) multiplies book × condition × hours (`1/(1+h/4000)`) × age (`max(0.4, 1−0.04y)`) × ±10% seeded noise on the `machinery.auction` stream. `auctionSettlement` (`machinery.ts:2106`) applies 3% commission and 15,000c transport. `auctionMeetsReserve` gates the gross hammer; a failed reserve stamps `not_sold`, posts the 7,500c fee **once** (`relistCostCents`), and `relist_machine_auction` charges no second fee.

Both `sell_machine` (`tools/registry/machinery.ts:1460`) and `settle_machine_auction` (`machinery-auction.ts:132`) price from engine truth, ignore caller price labels (`ignoredArgs`), require lien release and no active work order, and post one balanced set of `cash` / `equipment` / gain / loss entries. Closed listings (`sold`/`withdrawn`) refuse a second settlement; the machine is removed from the fleet so no outlet can sell it twice across a tick or year boundary. A lease is never sold (`LEASED_MACHINE`) and `repossessExpiredLeases` removes it at expiry. `scoring.ts#navCore` sums `machine.resaleValueCents` into the `machinery` NAV bucket (with a published 0.75 haircut), so the implement and its sale receivable/equipment balance are counted once.

## Entity-specific checks

- Used-unit mint: basis 900,000c (new price), condition 58, 2,000 h → `resaleValueCents ≈ 195,750c` against a 472,500c purchase; NAV bucket ≈146,812c. See [SUB-USED-NAV](../findings-and-fixes.md).
- `get_machinery_status` exposes `catalogResaleAnchorCents`, `fullConditionValueCents`, `resaleValueCents`, `conditionAtResaleCents`, `bookValueCents`, `saleQuoteCents` and `estimatedAgeYears` for an apples-to-apples check.

## Findings

- [SUB-USED-NAV](../findings-and-fixes.md) — Medium, open.

Back to the [pack index](../README.md).
