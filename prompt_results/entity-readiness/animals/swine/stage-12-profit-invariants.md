# Stage 12 - Profit, invariants and repeatability

**Verdict: Partially functional technically; economically negative on source arithmetic. Not verifiable as a full 365-day run without a runtime probe.**

**Evidence basis:** source-verified arithmetic and invariant reads. No fixed-seed run was executed (operator constraint), so no runtime result is claimed. The seed/ruleset/opening/horizon below are recorded but not executed.

**Persona record (recorded, not executed):** seed `farmbench-swine-audit-01`;
ruleset `realism_v1`; livestock detail `individual`; spatial 1 m with zones and
grid; opening scenario `standard` (10,000,000-cent starting capital fallback,
`MF-START-SWINE` facility instance, no swine herd); horizon 365 days, four
phases/day.

## What the design intends

Reconcile a fixed-seed 365-day swine year through 30,000-cent purchases,
facilities, four-part feed, water, labour, treatment, processing, freight and
manure handling against graded pork, piglets and any manure credit in the ledger
and NAV. Repeat a farrow-to-finish cycle to prove the 160-day interval, 0.4
replacement, colostrum effect and disease memory are durable across ticks and the
year boundary. Prove guard paths fail safely. Report technical support and
economic viability separately.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement` | observability/finance registries | read paths | none | none | reads ledger | NAV lines include livestock | livestock NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Exposed | `end_phase` / `end_day` drive the four-phase clock and Night systems | scheduler/observe entries | clock handlers | clock advance, tick systems | `src/farmbench/engine/tick.ts#runTick` | clock bounds | phase/day | settlements | `src/farmbench/engine/tick.ts#runTick` | source-verified |
| Reachable | `assertStateInvariants` validates livestock, housing, manure and the ledger after each tick | invariant hub | `runTick` | none | each tick | all persisted collections | n/a | balanced ledger | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Executed | purchase settles debit livestock/inventory, credit cash; sale settles book value and margin once | `buyLivestock`, `sellLivestock`, `sellLivestockProduct`, `send_to_processing` | handlers | ledger entries | Night pickup | balanced | receipts | one posting | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Effective | NAV consumes livestock value and weaned premium through `livestockNavLines`/`livestockNavValueCents` | `scoring.ts` | scoring | none | year end | opening vs current herd delta | NAV breakdown | asset/liability lines | `src/farmbench/engine/livestock-value.ts#livestockNavValueCents` | source-verified |
| Effective | farrowing interval survives the year boundary because it compares `lastFarrowingYearIndex * 365 + day` to the current ordinal | `breedLivestock` | tool | none | none | year-index stamps | `REBREEDING_TOO_SOON` | none | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` | source-verified |
| Effective | colostrum state resets on the year rollover and keeps a future-dated birth window closed | `resetColostrumForYear`, `colostrumStatus` | Night | colostrum counts | Night | herd colostrum | status | none | `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear` | source-verified |
| Effective | disease memory persists on the herd across ticks and year boundary until the timer ends | `advanceHerdDisease` | Night | disease seam | Night | herd disease | notices | none | same | source-verified |
| Guard | over-capacity purchase: `HOUSING_CAP_EXCEEDED` before cash | `buyLivestock` | handler | none | none | none | coded | none | same | source-verified |
| Guard | missing soy: output haircut, but no weight effect at the 140 kg cap | `evaluateRation`, `finalizeHerdTick` | handler/Night | multiplier only | Night | none | notice | none | same | source-verified |
| Guard | heat wave: thermal health/mortality scale with persisted levers | `thermalReserveForHerd` | Night | health/mortality | Night | herd state | no swine heat alert | mortality write-off | `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` | source-verified |
| Guard | ASF lock: sale blocked, but a vet visit clears it | `livestockSaleGate`, `callVetLivestock` | handlers | disease removal | none | none | QUARANTINE_BLOCK then clear | fee | `src/farmbench/engine/livestock/call-vet.ts` | source-verified |
| Guard | withdrawal sale: blocked with countdown | `saleGateForHerd` | handler | none | none | treatments | WITHDRAWAL_ACTIVE | none | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | source-verified |
| Guard | dead-animal sale: `DEADSTOCK_NOT_SALEABLE`, no cash | `livestockSaleGate` | handler | none | none | dead status | coded | none | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Repeatable | a second farrow-to-finish cycle reuses the same herd seam and 160-day gate; storage/production caps are bounded | breeding + detail caps | handlers/Night | rebreed | Night | `FULL_INDIVIDUAL_TABLE_CAP` 2500, `GENETICS_LEDGER_CAP` 400 | n/a | repeat | `src/farmbench/engine/livestock-cohorts.ts#FULL_INDIVIDUAL_TABLE_CAP` | source-verified |

## Economic reconciliation (source arithmetic, not a runtime result)

Per-head finisher, catalog prices, grade A, 140 kg:

| Line | Cents |
|---|---|
| Purchase (30,000) + 3-day starter feed (7.5 kg x 30) | -30,225 |
| Feed held 120 days at 2.5 kg/day x 30c | -9,000 |
| Manure handling 120 days x 1c | -120 |
| Processor pork: 140 kg x 2.20462 = 308.6 lb x 0.74 dressing x 75c | +17,127 |
| **Net before labour/housing** | **-22,218** |

Live/cull outlet at 140 kg x 165c/kg x condition factor 1.0 is 23,100c, still
-7,125c against purchase alone. Housing's 2c/head-day is published but never
charged (SW-17), so it does not appear.

Sow-piglet year (one farrow, one sow, 10 piglets weaned at 21 days, all fed at
2.5 kg/head/day):

| Line | Cents |
|---|---|
| Purchase + starter | -30,225 |
| Sow feed 365 d x 2.5 kg x 30c | -27,375 |
| Piglet feed 10 head x 21 d x 2.5 kg x 30c | -15,750 |
| Manure handling 365 d | -365 |
| Piglet sale 10 x 5,000 | +50,000 |
| Cull sow at year end 140 kg (live, condition 1.0) | +23,100 |
| **Net before labour** | **-615** |

The sow path is approximately break-even before labour and is the only path that
approaches positive; the finisher path is clearly negative. Both assume adult
per-head intake for piglets, which the model applies uniformly.

## Findings

- **SW-18** (Critical, money mint): `process_livestock` prices every removed head
  at the herd average, so a farrowed litter can be minted as finished pork.
- **SW-07** (High, economic): the finisher enterprise cannot cover its purchase
  price from any outlet.
- **SW-06** (High): purchased stock is already at the 140 kg cap, so gain and the
  missing-soy penalty cannot move weight.
- **SW-05** (High): the ASF guard can be bought off.
- **SW-02** (Medium): sow count does not scale litters, and per-head intake is
  uniform across sows, piglets and finishers.
- **SW-16** (Medium): no swine maturity/late-sale pricing.
- **SW-17** (Low): published housing cost is never posted.

## Technical vs economic result

- **Technical support:** partially functional. Purchase, ration, breeding,
  gestation, farrowing, grading, sale gates, manure and invariants all exist as
  source-verified mechanics. Dead stage roles, the dairy-only guide, the vet
  bypass and the heat-alert gap prevent a full pass.
- **Economic viability:** negative for buy-to-finish and approximately
  break-even for the sow-piglet year on source arithmetic before the
  `process_livestock` mint. The only clearly positive swine path in source is the
  aggregate-weight processing exploit (SW-18), which is a valuation defect rather
  than a legitimate enterprise return. Neither one fixed seed nor these
  arithmetic values establishes a profitable swine enterprise; a runtime probe is
  required to settle the realized ledger and NAV.

## Stage verdict rationale

Invariants and year-boundary durability are structurally supported by persisted
herd seams and ordinal date math. The economics are not viable for the finisher
and are marginal for the sow, and no run was executed to verify a 365-day
terminal state.
