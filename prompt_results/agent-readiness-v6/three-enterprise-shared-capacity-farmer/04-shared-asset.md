# Stage 4 - Shared asset

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: dairy + greenhouse + apiary · source-only, runtime **not re-probed**.

## What the agent must be able to do

The cooler and generator are debited once per use across all three enterprises, with wear, fuel
and power following the same state, and with the shared cost attributable to the enterprise that
caused it. Source shows the **debit-once and shared-state** halves are present, but the
**allocation** half is missing: every shared cost posts to a farm-level chart-of-accounts entry
with no `enterpriseId`, so there is no way to tell which of dairy, greenhouse or apiary consumed
the fuel/wear/power. This is the still-open **F105-01/TESC-01** finding, confirmed at current
symbols.

## Evidence matrix

| Step | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Register generator | `register_infrastructure_asset` (`assetId`/`asset_id`, `kind` in `REQUIRED_TOOL_ARGS`); `refuel_generator` | one entry; install wired when `kind === 'generator'` | `installGenerator(state, GENERATOR_REGISTRATION_KW=20, GENERATOR_REGISTRATION_FUEL_L=100)` | writes `state.extendedSystems.power.generatorKw/FuelL` (488-490) | `advancePowerNight` burns fuel on outage nights (361-434) | one farm-wide `PowerState`; `generatorInfrastructureFactor` reads farm-level condition (125-136) | `applyPowerAvailabilityBucket` writes opt-in `availabilityFactor` | fuel posted once to `utilities`/`cash` (378-391), **no enterprise tag** | `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`:103-104 / `#installGenerator`:477-521 / `#advancePowerNight`:361-434 | source-verified |
| Generator fuel debit | no public action (Night-only) | no tool; system-driven | `advancePowerNight` → `generatorNightFuelLitres` → `fuelDeliveryCostCents` → `postLedgerEntry` | debits `utilities`, credits `cash` | Night power pass | one memo `'Generator fuel: outage night'` once per night | power-availability bucket, outage notices | farm-level only | `src/farmbench/engine/power-system.ts#advancePowerNight`:361-434 (post 378-391) | source-verified (TESC-01) |
| Cooler operating cost | `register_infrastructure_asset` (flower cooler kind) / `manage_greenhouse` does not post cooler cost | no direct agent action for the debit; Night market pass | `postFlowerCoolerOperatingCost(state, clock)` | debits `utilities`/`storage`, credits `cash`, once-key per structure+day | `market-system.ts:551` Night sweep | one shared `'Flower cooler …'` posting per structure/day; memo prefix `FLOWER_COOLER_OPERATING_MEMO_PREFIX` | `flowerCoolerSpoilageFactor` reads cooler condition | farm-level only; read-only per-**crop** split in `flowerEnterpriseBudget` (848) | `src/farmbench/engine/infrastructure-assets.ts#postFlowerCoolerOperatingCost`:683-716 / `#flowerCoolerOperatingCostCents`:644-674; `src/farmbench/engine/flower-enterprise.ts#flowerCoolerAllocation`:350-368 | source-verified (TESC-01) |
| Dairy cooler | `service_cooler`, `collect_products` | livestock-prerequisite tools | dairy bulk-tank cooler helpers | per-herd `HerdCoolerState` seam; service cost `COOLER_SERVICE_COST_CENTS = 4500` | Night dairy pass | bulk-tank temperature / `BULK_TANK_CAPACITY_L` cap | dairy status | service cost is a farm-level posting; no enterprise split | `src/farmbench/engine/dairy-operations.ts#HerdCoolerState`:250 / `#COOLER_SERVICE_COST_CENTS`:296 | source-verified |
| Digestate handling | `settle_biogas_revenue`, `apply_digestate` | one entry in `diversificationToolEntries` | `settleBiogasRevenue`: `digestateKg × DIGESTATE_HANDLING_COST_CENTS_PER_KG (1)` | posts `'Digestate handling cost'` `fertilizer`/`cash` (1335-1346); revenue leg `cash`/`other_income` (1283-1300) | tool handler, once per settlement | farm-level ledger only | `get_enterprise_status` status read | farm-level only | `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`:293 / `#settleBiogasRevenue`:1282,1335-1346 | source-verified (TESC-01) |
| Ledger shape | `get_ledger` / finance reads | read-only tools | `postLedgerEntry(ledger, clock, memo, entries, onceKey?)` | `LedgerEntry = {accountId, direction, amountCents}`; `LedgerPosting = {id, day, phase, tick, memo, entries, onceKey?}` | finance/ledger systems | **no `enterpriseId`, no work-order id, no cost-centre field** on any entry | `get_ledger`, trial balance | one farm-level chart of accounts | `src/farmbench/engine/ledger.ts#LedgerEntry`:25-29 / `#LedgerPosting`:32-40 / `#postLedgerEntry`:150-156 | source-verified (TESC-01) |
| Ancillary caps | `record_ancillary_income`, `quote_custom_job`/`accept_custom_job` | finance / market-channel entries | `phaseAncillaryCapCents` (morning 6000, afternoon 9000, evening 4500, night 3000), `cappedAncillaryIncomeCents`, `seasonAncillaryRemainingCents` (4,000,000c), `ancillaryDominanceGuard` | caps income cumulatively per phase/season; real cash still posts | tool handlers + finance Night | cap state persisted in ancillary seam | cap/limit readouts | farm-level `cash`/`other_income`/`losses` | `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents`:41-47 / `#cappedAncillaryIncomeCents`:67-75 / `#seasonAncillaryRemainingCents`:32-37 / `#ancillaryDominanceGuard`:183-193 | source-verified |

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | Generator/cooler/digestate tools each have one registry entry; the Night fuel/cooler debits are system-driven and need no action. |
| Reachable | Pass (source) | Generator/cooler registration tools are phase-gated and prerequisite-consistent; ancillary caps are derived from state, not caller labels. |
| Executed | Not verified | No probe; Night callers (`advancePowerNight`, `market-system.ts:551`, finance sweeps) are live in source. |
| Effective | **Partial (source)** | The asset *is* debited once and wear/fuel/power share one state, but the cost has no enterprise identity: `LedgerEntry` cannot express which contender caused it (TESC-01). |
| Observable / recoverable | Partial (source) | The farm-level total is visible, but no tool discloses per-enterprise fuel/wear/power consumed; `get_action_capacity` exposes a single pool with no enterprise breakdown. |
| Settled / durable | Pass (source) | Once-key guards (`postOnceKeyedLedgerEntry`, memo-per-structure/day, `land-payment:` / `power-export-settlement:` keys) prevent double posting. |
| Repeatable | Pass (source) | Night debits recompute from the same persisted power/cooler state each day. |
| Economical | Not established | No fixed-seed run executed. |

## Notes

- The codebase **already contains the pattern a fix would use**, but only for flowers:
  `flower-enterprise.ts#allocateCents`:290-319 splits one integer-cent pool across weighted
  buckets without losing a cent, `#flowerActivityWeights`:327-348 weights by bunches on hand and
  settled bunches, and `#flowerCoolerAllocation`:350-368 feeds `flowerEnterpriseBudget` (848).
  This is a **read-only per-crop projection** - it never re-posts the ledger and is not
  per-enterprise. There is no equivalent for dairy, greenhouse or apiary.
- Grep over `src/farmbench` shows `enterpriseId` only in work orders (`work-orders.ts:444,542,605,
  623,1578`), id allocation (`core/ids.ts:149,231`), the `retire_enterprise` tool argument
  (`diversification.ts:657,667`) and observation projections. There is **no** `sharedCost` or
  `allocateCost` symbol and no enterprise field in `LedgerEntry`/`LedgerPosting`/`NavBreakdown`.
  **F105-01/TESC-01 is confirmed at current source** (source-verified).
- The resolved "shared ancillary caps live" item is re-confirmed here (ancillary-income.ts cap
  symbols above) and is not reported as open.
- No Critical/High finding in this stage; the Medium finding is F105-01/TESC-01.
