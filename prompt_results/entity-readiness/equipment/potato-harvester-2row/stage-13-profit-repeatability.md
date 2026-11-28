# Stage 13: Profit, invariants and repeatability

Entity: `potato_harvester_2row` (Potato harvester (2-row trailed)). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | n/a | source-verified |
| Reachable | n/a | source-verified |
| Executed | Not re-probed | runtime-probed (none) |
| Effective | Not re-probed | runtime-probed (none) |
| Observable/recoverable | n/a | source-verified |
| Settled/durable | Pass | source-verified |
| Repeatable/economical | Not re-probed | runtime-probed (none) |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |
| No fixed-seed dispatcher run executed this audit | `auditor record; runtime probe not authorized` | runtime-probed (none) | Not verified |

## Complete trace

- Cost seams for a season reconciliation: purchase/lease debit (`buyMachine`, `leaseMachineCostCents`), diesel (`fuel-pricing.ts`), attach/travel (`checkMachineConfigure`), service (2% + 12,000¢), parts (`repairQuoteCents`), lay-up (8,500¢) and resale/auction (`resaleValueAtCondition`, `auctionSettlement`).
- Persistence seams: condition, engine hours, service clocks, lay-up stamps and field stone/weed/pH state are stored on state and survive `runTick` in code; a second-season run was not executed here.
- No profitability figure is asserted: technical support and economic viability are reported separately, and neither the scripted reference nor one seed is used as evidence.

## Guard / probe note

No runtime probe was executed; every rejection path here is a source-verified code path, not a demonstrated dispatcher outcome.

## Findings touching this stage

- COMMON-01 [Medium] — A second purchase of the same equipment id is not refused (see `findings-and-fixes.md`).
- COMMON-06 [Medium] — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema (see `findings-and-fixes.md`).
- COMMON-07 [Medium] — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only (see `findings-and-fixes.md`).
- COMMON-08 [Medium] — Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one (see `findings-and-fixes.md`).
- COMMON-02 [Low] — Three prompt-cited machinery-system symbols are module-private, not exported (see `findings-and-fixes.md`).
- COMMON-03 [Low] — `configureToolEntries` is a barrel alias, not a second registration (see `findings-and-fixes.md`).
- COMMON-04 [Low] — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` (see `findings-and-fixes.md`).
- COMMON-05 [Low] — Repair downtime is not simply '2 or 4 days' (see `findings-and-fixes.md`).
