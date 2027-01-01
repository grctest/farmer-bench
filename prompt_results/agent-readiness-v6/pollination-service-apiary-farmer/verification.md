# Verification

Re-verification on **2026-12-28** against the current `src/farmbench/` and `lat.md/` tree.
Evidence class for every claim below is **source-verified** unless explicitly marked otherwise.
No fixed-seed dispatcher probe was executed; no `bun test`, full check chain or live provider was
run; no source, test, catalog, configuration or `lat.md/` file was modified.

## Fixed configuration for a future probe

| Setting | Value |
|---|---|
| Seed | `pollination-service-apiary-audit-2026-12-28` |
| Ruleset | `realism_v1` |
| Opening scenario | Default `createRun` standard opening (10,000,000¢ cash, one 40-acre field `F-001`, empty apiary, no crop stand) |
| Difficulty / observability | `standard` / `full` |
| Spatial / detail | 1 m spatial defaults; `individual` livestock detail |
| Horizon | 365 days / 1,460 ticks |

The opening facts are from `src/farmbench/engine/scenario.ts` (`STARTING_CASH_CENTS`, `fields`,
`apiary: []`) and `src/farmbench/engine/run-config.ts` (`resolveRunConfig` → `realism_v1`,
`SPATIAL_DEFAULTS`, `resolveLivestockDetail`).

## Method and evidence classes

- Read all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`,
  with emphasis on:
  - `lat.md/livestock.md#Apiary`
  - `lat.md/livestock.md#Shared apiary gates`
  - `lat.md/livestock.md#Pollination booking-fee fallback`
  - `lat.md/runner-scripts.md#Stress packs and scenario families`
  - `lat.md/validity-evidence.md#Coverage and methodology`
  - `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
  - `lat.md/lat.md`
- Traced from `TOOL_REGISTRY` through `providerVisibleTools`, `exportToolSchemas`,
  `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, `invokeTool`,
  `invokeApiaryTool`, `manageApiaryContracts`, `bees.ts`, `agronomy.ts`,
  `crop-completion-harvest.ts`, `observe-views.ts`, `scoring.ts`, ledger once-key helpers and
  `assertApiaryContracts`.
- Inspected the exported `manage_bees` schema by importing `exportToolSchemas` locally (static
  schema read, not a dispatcher probe).
- **Evidence classes:** `source-verified` for all substantive claims; no `committed-artifact` claim
  is used as current proof; no `runtime-probed` claim is made; prior finding IDs are historical
  leads only and were re-checked.

## Prompt symbol anchors

| Anchor | File | Symbol | Exported | Live callers / occurrences | Evidence |
|---|---|---|---|---|---|
| `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` | yes | yes | yes | `apiary.ts` route | source-verified |
| `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` | yes | yes | yes | `bees.ts`, `agronomy.ts`, `crop-completion-harvest.ts`, `apiary-harvest-capacity.ts`, observability | source-verified |
| `src/farmbench/engine/bees.ts#pollinationFactor` | yes | yes | yes | `agronomy-field-weather.ts`, `crop-completion-harvest.ts`, readouts | source-verified |
| `src/farmbench/engine/bees.ts#pollinationSensitivity` | yes | yes | yes | `agronomy`, `registry-apiary-contracts.ts`, observability | source-verified |
| `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive` | yes | yes | yes | `bees.ts#pollinationOfferFeeCentsPerHive`, settlement readout | source-verified |
| `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | yes | yes | yes | `invariants.ts` domain row 175 | source-verified |
| `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L` | yes | yes | yes | `colonyWaterHaulCostCents` → water handler | source-verified |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | yes | `createApiarySystem` forage-dearth test | source-verified |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | `observe-views.ts`, `registry/foundation.ts` | source-verified |

## Other source anchors and current-remediation checks

| Symbol / path | Current role | Result |
|---|---|---|
| `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool` | Routes `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts` | confirmed; F100-02 resolved |
| `src/farmbench/engine/bees.ts#pollinationContractIsInternal` | Classifies farm-owned fields as internal | confirmed; causes PS-02 |
| `src/farmbench/engine/bees.ts#rentedHivesForField` | Weighted rented-hive credit for one field | confirmed |
| `src/farmbench/engine/bees.ts#effectiveHives` | Farm-wide hive count; accepts excluded set | confirmed |
| `src/farmbench/engine/bees.ts#createApiarySystem` | Night apiary tick and contract settlement | confirmed |
| `src/farmbench/engine/bees.ts` `rentedOut` branch | Income vs expense direction and cash sync | confirmed; F100-01 resolved |
| `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` | Fixed 0.25 booking share | confirmed |
| `src/farmbench/engine/apiary-booking-fee.ts#pollinationDepositOnceKey` / `#pollinationDepositRefundOnceKey` / `#pollinationSettlementOnceKey` | Once-keyed ledger guards | confirmed |
| `src/farmbench/engine/agronomy.ts` `onFarmHiveCount` / `rentedHivesForField` | Flowering tick and zoned tick | confirmed |
| `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` | Harvest pollination recomputation | confirmed |
| `src/farmbench/engine/scoring.ts` `apiary` NAV bucket | Colony asset value in NAV | confirmed |
| `src/farmbench/engine/profit-opportunities.ts` `pollination_contract` | Opportunity text says "rent your colonies out for bloom" | confirmed; advertises PS-02 |
| `src/farmbench/engine/observe-views.ts` contract block | Contract countdown, settlement due, direction | confirmed |
| `src/farmbench/runner/scenario-library.ts` `apiary-fortnight` | Runs `apiary_season_loop` | confirmed; only `inspect` (PS-05) |
| `src/farmbench/runner/lifecycle-drivers.ts` `apiary_season_loop` | Day loop calls `manage_bees action=inspect` | confirmed; no accept/settle |

## `lat.md` references

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/tool-catalog.md` | yes | apiary tool group and `manage_bees` coverage read |
| `lat.md/tool-plumbing.md` | yes | bees/apiary plumbing and handlers read |
| `lat.md/tools.md` | yes | registry/dispatcher/observation model read |
| `lat.md/runner-scripts.md#Stress packs and scenario families` | yes | stress packs and scenario families read; no paid apiary scenario |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes | calibration/coverage/methodology read |
| `lat.md/livestock.md#Apiary` | yes | colony/contract design intent read |
| `lat.md/livestock.md#Shared apiary gates` | yes | colony-id, split and spray gates read |
| `lat.md/livestock.md#Pollination booking-fee fallback` | yes | 0.25 booking-share rule read |
| `lat.md/lat.md` | yes | index read; no animal-audit heading exists, so the animal entity contract is read from the `livestock.md` sections above |

## Stage verdict summary

| Stage | Verdict | Main evidence |
|---|---|---|
| 01 Contract exposure | Fully functional | one `manage_bees` registration; closed schema admits all contract actions/args; routed to `manageApiaryContracts` |
| 02 Colony reservation | Functional with caveats | accept writes seams and contracts; cancel/winter-loss release; PS-03/PS-04 cross-year/reposition gaps |
| 03 Fee authority | Blocked for revenue | calibrated 7750¢ midpoint + seeded 0.9–1.1 offer; caller-immune; **every public contract is internal** (PS-02) |
| 04 Yield contribution | Partially functional | `pollinationFactor` live at flowering and harvest; honey suppressed while rented; no reachable booking fee |
| 05 Recurrence & invariants | Mostly functional | `assertApiaryContracts` live; once keys; offer year-skip; invariant omits one-per-year/fieldId (PS-06); seam unsafe (PS-03) |

## Limitations

- No fixed-seed 365-day dispatcher probe was authorized, so no runtime registration, dispatcher,
  scheduler, Night or NAV result is claimed as executed today. The source trace proves the
  structural reachability gaps (`PS-02`, `PS-03`) without running the harness.
- The economic result of the narrow strategy is not measured. `PS-02` blocks the service-fee
  revenue before any economic comparison could be meaningful.
- No tests were run. Existing tests may fail or pass independently of this report; no test result
  is claimed.
- If the operator later authorizes a minimal probe, use the fixed configuration at the top of this
  file and record the seed, ruleset, opening and horizon with the result.

## Working-tree discipline

Only this report directory was written. No `src/`, `tests/`, catalog, configuration or `lat.md/`
file was changed, and no `prior/` or `probes/` directory was touched.


---

## Post-remediation verification (2026-12-31)

All commands below were run with `timeout 180` from the repo root.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-pollination-apiary.test.ts` | Pass — 7 tests, 0 fail (PS-01..PS-06 regressions) |
| `bun test tests/unit/runner/apiary-contract-tools.test.ts` | Pass — 6 tests, 0 fail (stale cross-year offer expectation updated to the corrected reservation contract) |
| `bunx biome check src/farmbench/engine/bees.ts src/farmbench/engine/apiary-contracts.ts src/farmbench/tools/livestock/registry-apiary-contracts.ts src/farmbench/tools/livestock/registry-apiary-upkeep.ts src/farmbench/engine/state/invariants-livestock.ts src/farmbench/runner/lifecycle-drivers.ts src/farmbench/runner/scenario-library.ts tests/unit/agent-readiness-v6-pollination-apiary.test.ts tests/unit/runner/apiary-contract-tools.test.ts` | Pass — 0 errors, 3 pre-existing warnings (unused type alias, shadowed variable, unused imports) |
| `lat check` | Ran — reports pre-existing repo-wide documentation issues (286); no new issue from the changed `lat.md` sentences was introduced |

### Additional targeted verification notes

- `tests/unit/runner/pollination-contract-timing-readiness.test.ts` fails at
  module-load time with `ReferenceError: Cannot access
  'WOOL_LB_PER_SHEEP_SHEARING' before initialization` in
  `src/farmbench/engine/animal-enterprises.ts:80`. This is a pre-existing
  import-order cycle unrelated to the apiary changes: the same 10 tests pass,
  0 fail, when the test file is copied to a temporary path with
  `registry-livestock.ts` imported first.
- `tests/apiary-economics.test.ts` and
  `tests/unit/agent-readiness-v6-honey-farmer.test.ts` hit the same
  `WOOL_LB_PER_SHEEP_SHEARING` init error; not re-run beyond the load failure.
- No full-suite, directory-wide type check, build, benchmark or golden
  regeneration was run.

### Runtime-probed evidence

- `runLifecycleDriver('apiary_season_loop', 'scenario-apiary-contract', 5)` run
  in the PS-05 test: `outcome: completed`, `choresRejected: 0`, one accepted
  `direction: 'rent-out'` contract present in `DriverResult.apiaryContracts`.
- Window-end Night settlement in the PS-02/PS-05 tests: `status: 'settled'` with
  `assertStateInvariants` passing.
