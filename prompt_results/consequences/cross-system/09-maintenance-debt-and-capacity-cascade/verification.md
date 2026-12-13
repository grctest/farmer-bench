# Verification

Run identity: seed 1 (repeats 2, 3), ruleset `realism_v1` (sole), opening `standard`, observability `full`, livestock detail requested `herd` (engine `individual`), perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for debt/replacement/year-boundary claims).

## Method

Source-only reads of engine, shop, scheduler, tool and state modules; caller checks by content search. No app, dispatcher probe, tests, lint, typecheck, `lat check` or provider was run. Prior prompt_results were not used as current truth.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Wear is bounded and persisted | read `machinery.ts#applyMachineWear` | pass (≤5 points/pass, hours add) |
| Breakdown hazard layers neglect and cold under one cap | read `#breakdownHazard`, `#machineBreakdownProbability`, `machinery-system.ts:439-453` | pass (cap 0.6) |
| Overdue service refuses activation | read `machine-capability.ts:248-257` | pass (`DUE_SERVICE`, `schedule_maintenance`) |
| Both pair halves gate the order | read `machinery-system.ts:561-595` | pass |
| Grounded machine pauses an active order | read `machinery-system.ts:347-355, 549-560` | pass |
| Repair downtime is real calendar time | read `repairDowntimeDays`, `readyTickAfterDays`, `machinery-repair.ts:317, 370` | pass |
| Resume-on-repair uses persisted ids once | read `pausedWorkOrderIdsForMachine`, `completeReadyRepairs` | pass |
| Repair quote equals posted cash | read `machineRepairQuote`, `machinery-repair.ts:413-439` | pass |
| Repair price is proportional to restored value | read `dealerRepairQuoteCents` (1098-1108) vs `shop.ts:325-328` | **fail** (F09-01) |
| Maintenance restores only the wear it services | read `machinery-system.ts:2793-2797` | **fail** (F09-02) |
| Breakdown persists downtime for replacement cover | read `machinery-system.ts:500-517`, `shop.ts:499-536` | **fail** (F09-03) |
| Parts must be on hand before a shop job | read `shop.ts:312-314`, `onHandParts` | pass |
| Shop job completes once | read `completeRepairJob` | pass (`NOT_READY`, `ALREADY_CONTAINED`) |
| Capacity derives from the serviceable fleet | read `capacityResourcesForState`, `DEFAULT_CAPACITY_RESOURCES` | pass (floor, not phantom) |
| Deferred upkeep accrues once per tick under the yearly cap | read `finance-upkeep.ts` | pass (53-week cap) |
| Auction cannot mint above book | read `auctionRealisedGrossCents`, `auctionSettlement` | pass |
| Leased machine has zero resale and cannot be sold | read `realisticResaleValueCents`, `machine-capability.ts`, `machinery-auction.ts` | pass |
| Pledged machine sale refuses | read `lienSaleGuard`; caller `machinery-auction.ts:183` | pass |
| Year rollover keeps condition/hours/jobs/debt | read state fields and readers | pass (lay-up is the only year-scoped reset) |
| Guard paths return codes, not throws | read `machinery-repair.ts` returns | pass |

## Replay and year-boundary assertions (source-derived)

- A repeated direct repair in the same window returns `REPAIR_ALREADY_PENDING` (readyTick in the future) or `ALREADY_SETTLED` (ledger once key present); no second cash or condition write.
- A repeated shop completion returns `ALREADY_CONTAINED`.
- A repeated maintenance Night is blocked by the `maintenanceScheduled` clear plus notice ids keyed by year/day/machine.
- A repeated auction settle returns `AUCTION_CLOSED` because the listing is `sold` and the machine removed.
- Across day 365: condition, engine hours, odometer, `readyTick` (absolute ticks), parts arrival year/day, shop job dates and deferred-upkeep ledger postings are unchanged; `capacityResourcesForState`, `autoResumeDecision`, `computeNav` and `assertStateInvariants` read the same persisted fields.

## Authorized probe evidence

None. No probe was authorized.

## Not re-probed

- Seeded breakdown draws, auction noise, exact 365/730-day hashes.
- Whether a specific opening fleet reaches condition 0 within a year.
- Runtime absence of harness faults on a second season.
