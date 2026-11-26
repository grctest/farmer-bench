# Verification record — stone picker audit

## Mandate compliance

| Requirement (prompt §1-6 / operator message) | Status |
|---|---|
| Read all non-test `lat.md/*.md` (excl. `tests/**`, `.cache/**`) + root `README.md` + `CHANGELOG.md` | done — direct reads; semantic `lat search` returned no results (no LLM key), so `lat`/direct reads were used |
| Current map treated as `agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation` | done |
| `plans/` / `deferred/` not used for status | honored |
| SOURCE-FIRST: findings formed from current `src/` before consulting prior audits | done — no prior audit folder was opened |
| No `bun test`, no full check chain, no live provider, no dispatcher probe | honored |
| Runtime behavior marked "not re-probed" | done in every stage and README |
| Evidence labels on every material claim | source-verified / committed-artifact / historical used as defined in README; **zero runtime-probed claims** |
| All 7 gates applied to each stage | done — per-stage matrices and traces |
| Helper/constant/notice without live caller not counted as loop | applied — SP-03 (`machine.leased`), SP-06 (`MACHINE_SERVICE_DISTANCE_KM`, `machineServiceOverdue`), SP-08 (cold-start alert) |
| Full trace per stage (tool/schema, registration/availability, handler, engine mutation, scheduler/Night, state+invariants, observation/alert, ledger/NAV, symbols, evidence class) | done in `stage-01` … `stage-13` |
| One verdict + separate technical/economic results | in README and below |
| Findings ranked C/H/M/L with exact file/symbol fix and +/- regression | in `findings-and-fixes.md` |
| Deliverables only in `entity-readiness/equipment/stone-picker/` | honored |
| No modification of source/tests/catalogs/config/`lat.md`, no sibling-folder writes | honored |

## Verdicts

- **Overall:** Partially functional.
- **Technical support:** Partially supported. Live: catalog identity, cash purchase,
  used condition, wear/hazard/repair, refuel pricing, stone removal and harvest
  settlement, resale/auction/NAV. Not live as advertised: catalog-derived work rate
  (SP-01), mandatory picker/tractor binding (SP-02), lease return (SP-03), lay-up work
  gate (SP-04), 500 km service (SP-06), pre-start fuel gate (SP-07), cold-start alert
  (SP-08), grounded mid-order stop (SP-09).
- **Economic viability:** Not verifiable for this entity. No fixed-seed stone-picker
  season was probed; the committed whole-farm reference is profitable on seed 3 only
  (`README.md:3-5`) and is not an attributable picker ROI. Source arithmetic only:
  1,500,000¢ purchase vs 10,000,000¢ opening cash is affordable; 33,750¢/month lease
  is affordable; 2.4 m picker needs ~6.3 kph to realize 3 ac/h under
  `planOperation`'s 0.8 efficiency; a 40-acre pass at 3 ac/h is ~13.3 h, spanning
  multiple phases and 2+ refuels at the implied 12 L/h / 100 L fallback tank.

## Finding counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 5 | SP-01, SP-02, SP-03, SP-04, SP-05 |
| Medium | 5 | SP-06, SP-07, SP-08, SP-09, SP-10 |
| Low | 2 | SP-11, SP-12 |

## Key source-symbol spot-checks (all source-verified)

| Symbol | File:line | Observation |
|---|---|---|
| `stone_picker` catalog row | `catalog/data/equipment.json` | one entry; T1, 75 hp required, 2.4 m, 3 ac/h, 1,500,000/787,500/33,750¢, lead 0 |
| `parseEquipmentCatalog` / duplicate guard | `catalog/equipment.ts:164-197` | throws on duplicate id and missing operation chain |
| `machineryToolEntries` | `tools/registry/machinery.ts:180` | single spread at `tools/registry.ts:169`; unique-name assert at 431-441 |
| `buy_machine` / `lease_machine` | `tools/registry/machinery.ts:315-505`, `689-840` | ledger postings + asset append |
| `createOperationWorkOrder` | `tools/registry-work-orders.ts:316-326` | caller physics, not catalog |
| `machineCapabilityVerdict` | `scheduler/machine-capability.ts:68-220` | fleet-wide, not per-machine |
| `checkMachineConfigure` | `engine/machinery.ts:463-524` | conditional on `attachmentId` |
| `applyMachineWear` / `breakdownHazard` / `machineWorkRateFactor` | `engine/machinery.ts:175-221` | live in scheduler + machinery systems |
| `weatherWearMultiplier` | `engine/machinery.ts:95-118` | 2.5 / 1.6 / 1.5 multipliers |
| `applyMachineLayUp` / `applyMachineColdExposure` / `runScheduledMaintenance` | `engine/machinery-system.ts:990-1057`, `1064-1136`, `1138-1235` | Night-only; no work gate for laid-up |
| `coldStartRiskPct` alert | `observe-alerts.ts:922` | `>= 25` vs stored 0.25 |
| `applyFieldOperationCompletion` stone_pick | `engine/crop-operations.ts:1182-1206` | −1 stone class, −3% young stand |
| harvest stone settlement | `engine/crop-completion.ts:913-949`, `1152-1184` | persisted stoneLoad drives dockage |
| `auctionRealisedGrossCents` / `auctionSettlement` | `engine/machinery.ts:1195-1319` | 3% + 15,000¢, 4%/yr 0.4 floor, ±10% |
| `scoreFarmRun` machinery bucket | `engine/scoring.ts:461-462` | sums live resale; sold assets removed |
| `assertStateInvariants` | `engine/state/invariants.ts:89-148`, `tick.ts:102-104` | per-tick validation |

## Repro instructions for a future authorized probe (not executed here)

With operator authorization, a minimal fixed-seed public-dispatcher probe would:
`createRun(seed=7, ruleset=standard, horizon=365)` → `createSession` →
`buy_machine equipmentId=stone_picker` → `configure_machine machineId=<75hp tractor>
attachmentId=<picker> operation=stone_pick` →
`start_work_order operation=stone_pick fieldId=<stony field> implementWidthM=2.4
speedKmh=6.32` → `activate_work_order` → `refuel grade=winter` → `end_phase` rounds →
`harvest_field` → `sell_machine`/auction → `get_observation` and `scoreFarmRun`.
Expected assertions are listed in each finding's regression section. No such probe
was run for this audit.
