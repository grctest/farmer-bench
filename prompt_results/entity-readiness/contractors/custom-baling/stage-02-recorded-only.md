# Stage 2 - What the hire actually does versus what it only records

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour **not re-probed**.

## Verdict

**Pass on recorded-only honesty.** A paid baling hire records week, field, acres, crew-days and a locked cost, posts one contractor expense, moves contractor standing +2, and creates **no** hay, bale moisture, feed inventory or field change. No hidden caller converts a paid booking into dry feed. Two gaps remain: the immediate hire does not persist its booking terms at all (BAL-09), and the hire neither reads nor requires a windrow, so it is indifferent to the curing risk it tells the agent to manage (BAL-08).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `hire_contractor` `service:'baling'` | machinery, order 72, `M/A/E`, `available: externalLaborAllowed` | `hireContractorToolEntry` | none for baling | none | immediate: no scheduled item; booked: `contractor_booking` | booking alert (booked only) | `contractor_expense` / `cash` | `src/farmbench/tools/registry/machinery/hire-contractor.ts#RECORDED_ONLY_CONTRACTOR_SERVICES` | source-verified |
| Reachable | same | field must exist; acres integer and <= field acres; capacity week must have room | handler lines 285-372, 716-725 | - | - | - | - | - | `#hireContractorToolEntry` | source-verified |
| Executed | booked window | `startDay`/`bookOnly` branch | handler lines 379-713 | appends scheduled item | `settleDueContractorBookings` at Night | `contractor_booking` with `effectKind:'recorded_only'` | `CONTRACTOR_BOOKING_SETTLED` notice | one posting at settlement | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` | source-verified |
| Executed | immediate | no `startDay` | handler lines 714-1316 | no field mutation | none | completed `bale_straw` work order, no booking | none | one posting at call time | `#hireContractorToolEntry` | source-verified |
| Effective | - | - | - | no moisture, quality, feed or residue variable changes | - | unchanged | - | cash only | `src/farmbench/engine/forage.ts#baleForage` is not called | source-verified |
| Observable | - | - | - | - | - | - | `recordedOnly` flag, `nextEnablingTool`, baling booking alert | - | `src/farmbench/engine/observe-alerts.ts#contractorBookingAlerts` | source-verified |
| Settled | - | - | - | - | - | ledger balanced; NAV carries booked cost as obligation | - | NAV falls by the cost | `src/farmbench/engine/scoring.ts#outstandingObligationsCents` | source-verified |

## Trace

### 1. Immediate baling hire (`startDay` absent)

1. Service validates against the local nine-service list (`hire-contractor.ts` lines 229-246).
2. Field resolves (`285-288`); requested acres are integer-checked (`349-362`) and capped by field acres (`363-369`), then replaced with `field.acres` (`372`; BAL-03).
3. `crewDays = max(1, ceil(acres/10))` (`715`).
4. `bookContractor` checks the current week's pool (`716-725`). On failure the handler returns `CONTRACTOR_UNAVAILABLE` with a next-week hint and a refusal notice; state is otherwise unchanged (`726-747`).
5. `ratePerAcre` is the state-derived booking quote; a below-quote offer is rejected and an above-quote offer is echoed as ignored (`748-776`).
6. `costCents = round(ratePerAcre * acres)`; cash is checked (`777-788`).
7. `opMap.baling = 'bale_straw'` (`789-800`). None of the effect branches matches baling: only `harvest`, `spray`, `tiling` and `till` mutate `next` (`861-1210`). `effectNote` stays `'recorded'`.
8. One balanced posting debits `contractor_expense` and credits `cash` (`1211-1223`); `finance.cashCents` is reset from the ledger (`1266-1270`).
9. A completed `bale_straw` work order with `machineId: null`, `operatorId: null` and no `effectData` is appended (`1227-1260`).
10. `adjustReputation(state, COUNTERPARTY.contractor, 2, 'contractor job honoured')` (`1261-1276`).
11. Result data carries `recordedOnly: true`, `nextEnablingTool: 'manage_forage'`, `effect: 'recorded'`, `fuelCents: 0`, `wearHours: 0`, `machineId: null` (`1277-1315`).

The appended order is inert: the machinery wear pass skips it because `lastProgressHours` is absent and no bound machine exists (`machinery-system.ts` lines 1227-1254), no scheduler hook runs on an already-complete order, and `bale_straw` is not in `RECORDABLE_OPERATIONS` (`operations-log.ts` lines 18-24). It is a durable field reference only - which is what makes BAL-01 possible.

### 2. Booked baling window (`startDay` or `bookOnly`)

1. Window terms validate: `startDay` 1..365 and not today (`hire-contractor.ts` lines 396-419), `endDay` within `startDay..365` (`420-437`), no overlapping same-service/same-field booking (`438-469`), cancellation term is exactly 25% if supplied (`470-485`), record cap 32 (`486-495`).
2. Capacity is checked for the start week (`546-557`); `lockedCostCents = round(ratePerAcre * acres)` (`613`).
3. A scheduled item persists `productId:'baling'`, `quantity: crewDays`, `supplierId: fieldId`, `amountCents: lockedCost`, `acres`, `weekIndex`, `ratePerAcreCents`, `effectKind:'recorded_only'` and a written `contractorSpec` (`641-673`).
4. At Night, `settleDueContractorBookings` (`labor-system.ts` lines 550-555) charges the item once, keyed by `NOTICE-CONTRACTOR-BOOKING-<id>` (`coop-system.ts` lines 1148-1155), posts `contractor_expense`/`cash` (`1414-1426`), removes the item and applies +2 standing (`1427-1454`).
5. For baling, `contractorBookingFieldEffect` returns the state untouched because the item is `recorded_only` (`coop-system.ts` lines 994-1000). No work order is produced.

### 3. No hidden feed-minting caller

- Forage lots are minted only by `baleForage` (`forage.ts` lines 1001-1230), reached only from `applyForageWorkOrderCompletion` (`forage.ts` lines 1309-1413), which is called only from `applyFieldOperationCompletion` for orders whose `effectData.kind === 'forage_field'` (`crop-operations.ts` lines 1641-1655).
- The immediate contractor order has no `effectData`; the booked baling hire produces no order. Neither can satisfy that branch.
- The generic `bale_straw` completion branch (`crop-operations.ts` lines 2316-2345) mints `straw-bedding` (not hay/feed) from field residue. It runs only for a scheduled `bale_straw` order completed through the scheduler hook; the contractor order is minted complete and never enters that hook.
- `effectKind === 'recorded_only'` is read only by `contractorBookingFieldEffect` (returns state), `recordedOnlyContractorBookingsForState` (read-only labour view, `workforce.ts` lines 1326-1344) and observation (`observe-views.ts` lines 5445-5450). None mints inventory.

### 4. Curing and wet-baling risk stay with the farmer

The windy-row moisture model, rain hits and quality loss are owned by the forage enterprise: `cureWindrowDay` (`forage.ts` lines 570-597) drys/rewets a windrow, `advanceForageNight` (`773-791`) advances it each Night, `baleForage` refuses bales at/above `WET_BALING_SEVERE_MOISTURE_PCT` (`1001-1022`; gate from the alfalfa handling profile, lines 150-152) and stamps nightly combustion risk for wet-but-admitted bales (`1120-1131`, settled at `824-849`). The hire touches none of these functions, cannot waive them, and cannot set bale moisture. The baling booking alert says exactly that: "records cost only ... curing/moisture risk stays with you" (`observe-alerts.ts` lines 2922-2942).

### 5. What the record contains

- Booked: the full terms are durable in `scheduled` and disclosed by observation (`observe-views.ts` lines 5431-5505) and the payable wall (`obligations-night.ts` lines 52-57 and 126-138).
- Immediate: the terms exist only in the tool result (transient) and the ledger memo `Contractor baling <field>` plus the anonymous completed order. There is no scheduled item, so `recordedOnlyContractorBookingsForState` and the observation booking list do not show it (BAL-09).

## Findings

- BAL-08 (Medium) - no windrow/residue/curing precondition or moisture disclosure.
- BAL-09 (Medium) - immediate hire persists no booking terms or crew-day drawdown.

## Not re-probed

The absence of a feed effect is proven by source reachability, not by executing a baling hire. A dispatcher probe would be needed to observe it at runtime.
