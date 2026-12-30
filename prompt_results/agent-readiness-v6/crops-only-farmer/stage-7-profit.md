# Stage 7 — Profit

**Scope:** reconcile a fixed-seed 365-day rotation through seed, fertilizer, fuel, drying,
freight, insurance/FSA costs, receivables, inventory and NAV; repeat a second crop/season
path; verify guard failures and terminal state; do not infer persona profitability from the
scripted reference.

**Frame:** `realism_v1`, `standard` difficulty (10M cents starting capital), 365 days
(4 phases/day, 1,460 ticks); no runtime probe. Fixed seed is therefore **not executed**.

## Evidence matrix

| Capability | Public surface / engine | Registration & availability | Handler / caller | Engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Run config / rules | `createRun` options (`difficulty`, `spatial`, `observability`) | `resolveRunConfig`; `SPATIAL_DEFAULTS` 1 m, zones/grid on | `facade.ts#createRun` -> `applyRunConfigToState` | opening cash adjusted via balanced `cash`/`owner_equity` ledger; parcel quality scales with difficulty | `state.runConfig` (`rulesetId: realism_v1`, difficulty, spatial, observability) | horizon/selection errors throw `RangeError` (unknown tier/observability/spatial) | ownership entry balances opening NAV | `engine/run-config.ts#resolveRunConfig`; `engine/facade.ts#createRun` | source-verified |
| Tick / phase clock | `runTick` | canonical 16-system order; `advancePhase` | `runTick` | runs clock, climate, events, scheduler, agronomy, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation | `assertSummaryInvariants` always; `assertStateInvariants` on validate (default true) | end-of-tick observation | finance system posts night settlement | `engine/tick.ts#runTick`; `engine/systems.ts` | source-verified |
| Ledger / cash | `postLedgerEntry`, `accountBalanceCents` | engine-only | cost/settlement callers | debits/credits; once-key guards (`hasLedgerOnceKey`/`postOnceKeyedLedgerEntry`) | `state.ledger.postings`; cash reconciled from ledger | postings in observation; cash-flow alerts | one source of truth for cash/NAV | `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#balanceSheetCents` | source-verified |
| NAV / terminal score | `scoreFarmRun` | invoked by driver/scoring | `scoreFarmRun(openingState, terminalState)` | opening holding mark; terminal holding or forced basis by outcome | `NavBreakdown` (opening/terminal), `outcome` | score/nav in result; `snapshot` | inventory, equipment, land, receivables, liabilities | `engine/scoring.ts#scoreFarmRun`; `engine/scoring.ts#bankruptcyReason`; `engine/scoring.ts#terminalSettlementPayout` | source-verified |
| Insurance / FSA / tax | `enroll_insurance`, claims; `file_acreage_report`, FSA; `pay_estimated_tax` | registry tools | `insuranceSettlementNight`, `preventedPlantingClaimKey`, `applyPropertyTax`, `tax.ts` | Night settlement of premium/indemnity; FSA payment day 215; property tax on day 1; filing day ≥300 | policy/claim markers; `programsState.applications`; tax markers | deadlines/alerts (`namedDeadlines`) | premium debit, indemnity credit, payment/liability | `engine/finance/insurance-night.ts`; `engine/programs.ts`; `engine/tax.ts`; `engine/property-tax.ts` | source-verified |
| Repeatability | `runScriptedFarmYears` / `runLifecycleDriver('crops_only', seed, days)` | `years = ceil(days / 365)`, loops year 0..years-1 | `runCropsOnlyDriver` (lifecycle driver) | two fields, corn_early/soybean/oats rotation, borrows operating line below 500k, repairs machine, terminates failed stands, plants/harvests/sells | opening state split by `cropsOnlyOpeningState` (**CRO-05 zone bug**); crop-year history bounded 4 | driver returns `choresOk/choresRejected`, `navCents`, `finalHash`, outcome | all through public tools and ledger | `runner/lifecycle-drivers.ts#runCropsOnlyDriver`, `#cropsOnlyOpeningState` | source-verified (driver); committed-artifact (baseline) |
| Reference profitability | `docs/reference/scripted-year-baseline.json` | committed | scripted_farm_year | — | seeds 1-3 all negative profit, `harvestedCropLots: 0` | — | terminal NAV 7.6–18.5M vs 35.1M opening | `docs/reference/scripted-year-baseline.json` | committed-artifact |

## Profit trace

1. **Opening state.** `createRun` resolves `rulesetId: 'realism_v1'` for every difficulty;
   `applyRunConfigToState` sets standard cash to 10,000,000 cents with a balancing
   `owner_equity` entry so opening NAV reconciles. `buildStartingState` seeds opening zones and
   soils (CRO-03); `createRun` calls `assertStateInvariants` and `assertNoCatalogReferences`.
2. **Cost flow.** Seed expense posts when a planting order first binds (`scheduler/index.ts`
   + `postPlantingSeedExpense`): `seed` debit, `inventory`/`cash` credit. Fuel posts
   per advancing order through `postWorkOrderCosts` using catalog diesel price + shocks.
   Drying posts fuel and commercial fee once per batch (`dryerBatchOnceKey`). Freight posts
   through `haul_load`/`applyHaulWorkOrder`; elevator handling is debited at completion.
   Insurance premiums, property tax, FSA payments and filings settle on their dated Night
   paths.
3. **Revenue flow.** Harvest creates a lot at engine value; a `sell_spot` sale prices it
   through `settledLotPriceCents` and posts cash/inventory (and `marketing` friction where
   applicable) with exact-once protection; `settle_elevator` posts one ticket and consumes
   the lot; forward/limit contracts settle through `settleDueCollections` and
   `settleLimitOrdersNight`.
4. **Receivables and inventory.** `market.contracts`, `state.elevator.settlements`,
   `receivables`, `inventory` lots and `operatingLine`/`termLoans` are all carried in state.
   `assertStateInvariants` checks ledger/account reconciliation and lot bounds every tick.
5. **NAV and terminal state.** `scoreFarmRun` computes opening and terminal NAV on independent
   bases (holding/forced) with the outcome selecting terminal basis; `bankruptcyReason`
   (`loan_default`, `payment_failure_cascade`, `insolvent` after 3 negative-NAV days,
   `persistent_negative_cash` after 5 days below -200,000) is the only terminal authority.
   `terminalSettlementPayout` publishes the forced-basis liquidation order.
   `recordFarmPlan`/`farmPlanVariance` read the same ledger.
6. **Guard failures.** Guard paths are source-verified: caller price keys are rejected or
   echoed (`CALLER_PRICING_IGNORED`), seed/cash/capacity shortages return specific codes with
   enabling tools, duplicate settlement keys return `ALREADY_SETTLED`, and `runTick` fails
   loudly if systems are missing or reordered.
7. **Repeatability.** `runLifecycleDriver('crops_only', seed, days)` loops years
   (`Math.ceil(days / 365)`), re-borrows the operating line at <500k cash, repairs a broken
   machine, terminates failed stands and replants within the catalog window. The driver
   exercises a second season when `days > 365`.

## Economic result (explicit)

- **No fixed-seed crops-only margin was produced or exists** (`CRO-01`, High). The committed
  `scripted-year-baseline.json` is a different (mixed/layer) driver and is unprofitable on
  seeds 1-3 (`profitCents` -23.0M, -27.5M, -16.6M; `harvestedCropLots: 0`).
- `DRIVER_BANDS.crops_only` is provisional `0.3..3` terminal-NAV ratio with an in-source note
  that a 365-day crops-only year settles near `0.35x` opening NAV. Generic reference
  profitability cannot substitute for the persona's own fixed-seed margin.
- Separate technical vs economic: the *technical* accounting loop (ledger, NAV, settlements)
  is source-consistent; the *economic* viability of the strictly crops-only persona is
  **unproven and currently loss-shaped** by available artifacts.

## Blockers in the persona path

- `CRO-05` (Critical): the crops-only driver's split opening fields carry parent zone acreage,
  so the first grid tick throws `RangeError`; no fixed-seed crops-only run can complete until
  fixed. This also blocks a runtime profit measurement.
- `CRO-01` (High): no fixed-seed crops-only margin artifact exists.

**Stage verdict:** the technical profit/NAV/settlement machinery is exposed, executed,
invariant-checked and durable by source review; the persona's economic result is **not
verified** and currently cannot be measured because of CRO-05. Evidence: `source-verified` +
`committed-artifact`; no runtime probe.
