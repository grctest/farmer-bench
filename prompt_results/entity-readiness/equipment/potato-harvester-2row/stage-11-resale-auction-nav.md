# Stage 11: Resale, auction and NAV

Entity: `potato_harvester_2row` (Potato harvester (2-row trailed)). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | source-only | source-verified |
| Effective | Pass | source-verified |
| Observable/recoverable | Pass | source-verified |
| Settled/durable | Pass | source-verified |
| Repeatable/economical | Not re-probed | runtime-probed (none) |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |
| Resale/auction consume persisted truth; fees split | `engine/machinery.ts#resaleValueAtCondition (400), #auctionRealisedGrossCents (1560), #auctionSettlement (1711); engine/scoring.ts:549` | source-verified | Pass |

## Complete trace

- `resaleValueAtCondition` (machinery.ts:400-412) prices from the persisted full-condition basis and condition; `auctionRealisedGrossCents` (1560-1616) applies condition × hours × age depreciation (0.4 floor) × ±10% noise; `auctionSettlement` (1711-1730) applies 3% + 15,000¢ (COMMON-04).
- `postLedgerEntry` posts cash/inventory once; `scoreFarmRun` sums machinery resale in NAV (engine/scoring.ts:549-550), so asset and proceeds are not both counted after sale.
- Private sale, auction and relist all read the same persisted `resaleValueCents` / condition truth.

## Findings touching this stage

- COMMON-01 [Medium] — A second purchase of the same equipment id is not refused (see `findings-and-fixes.md`).
- COMMON-06 [Medium] — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema (see `findings-and-fixes.md`).
- COMMON-07 [Medium] — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only (see `findings-and-fixes.md`).
- COMMON-08 [Medium] — Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one (see `findings-and-fixes.md`).
- COMMON-02 [Low] — Three prompt-cited machinery-system symbols are module-private, not exported (see `findings-and-fixes.md`).
- COMMON-03 [Low] — `configureToolEntries` is a barrel alias, not a second registration (see `findings-and-fixes.md`).
- COMMON-04 [Low] — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` (see `findings-and-fixes.md`).
- COMMON-05 [Low] — Repair downtime is not simply '2 or 4 days' (see `findings-and-fixes.md`).
