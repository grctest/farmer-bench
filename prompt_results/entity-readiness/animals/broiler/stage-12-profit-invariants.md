# Stage 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day broiler year through chick placement, phase rations, water, bedding, vet and chores, then through the single live/processing sale, manure and receivables to NAV — confirming value appears only at sale. Repeat a second batch to prove the hatchery seam, phase paths and FCR are durable, then prove the guard paths fail safely (out-of-range batch, wrong-phase ration, HPAI, active-withdrawal sale). Use `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` to confirm the batch and its receivable survive the next tick and year boundary. Do not infer profitability from the scripted reference or one seed; report technical support and economic viability separately.

**Stage verdict: partially functional (source-verified).** The loop is wired and durable; the `live_sale_only` NAV contract is violated (F-01) and no fixed-seed probe was run, so runtime and profitability are not established.

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Tick choke point | `runTick` | `advancePhase` + ordered systems + `assertSummaryInvariants` | full `FarmState` | `buildObservation` | system order includes `livestock`, `labor`, `finance`, `scoring` | `src/farmbench/engine/tick.ts#runTick` | source-verified |
| Observation / status | `get_observation`, `get_herd_status` | `buildObservation`, `observe-views` | reads only | `poultryNextActions`, `poultryAlerts`, herd detail (`poultry`, brooder, litter, withdrawal, welfare) | `get_nav_breakdown` | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger post once | internal | `postLedgerEntry` (once-keyed where needed) | journal rows | n/a | `cash` reconciliation via `assertSummaryInvariants` | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Score includes the batch | `get_nav_breakdown`, `scoreFarmRun` | `scoreFarmRun` -> `navCore` | `livestock` sum + `herdConditionCents` overlay + receivables | `NavBreakdown` | holding and forced-liquidation bases | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#navCore` | source-verified |
| Invariants on the batch | `runTick` | `assertStateInvariants` -> `assertLivestock`, `assertPoultryState` | validates head/reserves/health/poultry batches | throws on violation | n/a | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Second batch repeatability | `manage_poultry action=set_eggs` after sale | `setIncubatorEggs` -> `compactPoultryBatches` | `finish` batches archived; pipeline cap freed; same herd id | `poultryNextActions` | egg cost debited again | `src/farmbench/engine/poultry.ts#compactPoultryBatches` | source-verified |
| Year boundary | `runTick` day 365 -> next year day 1 | `advancePhase`, `advanceSpeciesChoresNight`, `advanceHatch...` | `daysSinceBirth` persisted; `herd.manureKg` retained; `poultryCycle` retained | `get_observation` | receivables carry `dueYearIndex` | `src/farmbench/engine/clock.ts#advancePhase`, `market-system.ts#settleDueProcessing` | source-verified |
| Guard: out-of-range batch | `buy_livestock` | `buyLivestock` | none | `BATCH_BELOW_MINIMUM` / `HOUSING_CAP_EXCEEDED` | none | `registry-livestock-sales.ts` | source-verified |
| Guard: wrong-phase ration | tick | `herdDiscipline` | gain cut 0.6 | `HUSBANDRY_DISCIPLINE` | n/a | `livestock-husbandry.ts#herdDiscipline` | source-verified |
| Guard: HPAI | Night / report / depopulate | `advanceHerdDisease`, `depopulationPlan` | standstill + zone + depopulate | alert + notice | indemnity once | `livestock-disease.ts`, `livestock-reportable.ts` | source-verified |
| Guard: active-withdrawal sale | all outlets | `livestockSaleGate` | none | `WITHDRAWAL_BLOCKED` | none | `livestock-sale-gate.ts`, `livestock-health.ts` | source-verified |

## Profit arithmetic (source-derived, not a probe)

Per head at catalog list prices, 63-day grow-out:

- Chick: `purchase_price_cents_per_head` 400.
- Feed: 0.11 kg/day × 63 d = 6.93 kg; phase-correct list prices 55/50/45 c/kg for days 0–21/22–42/43+ -> `2.31*(55+50+45) = 346.5` c.
- Manure handling: `MANURE_HANDLING_CENTS_PER_HEAD_DAY = 1` × 63 = 63 c.
- Subtotal before water/bedding/vet/chores: ~809.5 c.
- Revenue at processing (3.5 kg, dressing 0.72 -> 5.56 lb, 130 c/lb): 722 c at grade A, × up to 1.08 welfare premium ≈ 780 c.
- Gross margin at default list prices: roughly **−30 to −90 c/head** before water, bedding, vet, chores and transport; the live-head outlet pays only 206 c/kg live (~721 c at 3.5 kg, minus commission/shrink) so it is not a better route.

This is a **source-derived arithmetic estimate only**; actual margins depend on feed price index, welfare standing and processor standing, and no fixed-seed run was executed. It does not establish batch profitability either way.

## Trace

- **Exposed:** the full chain is exposed across `buy_livestock`, `create_housing`, `manage_livestock` (feed/water/treat/sell/microclimate/depopulate), `manage_poultry`, `perform_species_chore`, `send_to_processing`, `process_livestock`, `manage_manure_storage`, `get_herd_status`, `get_observation`, `get_nav_breakdown`.
- **Reachable:** every stage has an enabling path from the opening farm, no hidden prerequisite beyond having a herd, and every rejection names a tool.
- **Executed:** the systems order (`clock`, `climate`, `events`, `scheduler`, `agronomy`, `livestock`, `apiary`, `aquaculture`, `machinery`, `labor`, `markets`, `supplyShocks`, `competitors`, `finance`, `scoring`, `observation`) is the single choke point; the broiler lifecycle runs in the `livestock` system (herd tick), the `labor` system (Night: hatchery, species chores, predator), and the `markets` system (processing receivable settlement).
- **Effective:** persisted truth drives growth, grade, price, withdrawal and HPAI; the caller cannot inject weight/grade/price.
- **Observable and recoverable:** observation + `get_herd_status` + alerts + specific codes; recovery paths are named.
- **Settled and durable:** ledger postings reconcile to `cashCents` via `assertSummaryInvariants`; livestock value write-downs match removed head; the processing receivable is booked once and collected once.
- **Repeatable:** second batch path is the same hatchery seam with compaction; batch either stays via `poultryCycle` or is re-bought.
- **Failing:** `herdConditionCents` raises holding NAV for a growing batch before sale (F-01).

## Findings

- **F-01 (High)** — see stage 08; repeated here because it is the one place the "value only at sale" reconciliation fails.
- **F-12 (Low):** the source-derived margin is negative at catalog list prices; this may be intentional (provisional estimates) but should be recorded as an economics calibration gap rather than a hard defect.

## Regression scenarios

- **Positive:** fixed seed, buy 2,500 broilers -> tick 63 days with phase-correct feed/water -> `scoreFarmRun` before sale has `livestock` = 1,000,000 c and `herdConditionCents` = 0; `send_to_processing` -> receivable equal to sale value; one Night later cash reflects it; `assertStateInvariants` passes at each phase boundary and the year rollover.
- **Negative:** a second batch set after the first finishes is accepted (not blocked by the 12-batch cap); an out-of-range buy, wrong-phase ration, HPAI depopulation and withdrawal sale all reject without mutating persisted state.
