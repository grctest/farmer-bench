# Verification — self-propelled sprayer audit

## What was verified

| Item | Result |
|---|---|
| Persona fixed | seed `7`, ruleset `standard`, canonical opening scenario (day 1, year 0), horizon 365 days |
| Design docs read | All non-test `lat.md/*.md` relevant to the entity plus root `README.md` and `CHANGELOG.md`; `lat.md/tests/**` and `lat.md/.cache/**` excluded; `plans/` and `deferred/` **not** used for status |
| Current implementation map | `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` |
| Source-first | Findings formed from current `src/farmbench/` before consulting prior audits; no prior audit used to establish status |
| `bun test` / full check chain / live provider / dispatcher probe | **Not run.** Runtime marked **not re-probed** |
| `lat check` | Invoked after deliverables via the required tool; it returned `Check failed`. The `lat` CLI binary is not present in this environment (`execFileSync("lat", ...)` resolves to ENOENT; the same unavailability makes `lat search` return "No results found"). No validation error detail was emitted, and no `lat.md/` file was modified, so this is an environment/tooling limitation rather than an audit-content failure. |
| Source or catalogs/config/tests/lat.md modified | **No** — all writes confined to `entity-readiness/equipment/self-propelled-sprayer/` |
| Sibling entity folders | Not touched |

## Evidence-class inventory

| Class | Used for |
|---|---|
| **source-verified** | Every stage gate finding, every finding in `findings-and-fixes.md`, all exact `file:line` symbols, handler/engine/Night/ledger traces, caller searches, rollback/idempotency structure |
| **committed-artifact** | `catalog/data/equipment.json` (prices, 12 L/h, 400 L, 35-day lead, capabilities, tier), `catalog/data/run-modes/modes.json` (opening cash), `catalog/data/finance/finance.json` (loan cap), `CHANGELOG.md` / `lat.md` design claims; dated evidence only, not runtime proof |
| **runtime-probed** | **None.** No `createRun`/`createSession`/`invokeTool` execution was performed |
| **historical** | Prior `agent-readiness*/`, `code-quality*/`, sales/environmental audits were not consulted for status; no historical claim is used in a verdict |

## Gate-by-gate rollup

| Gate | Stages passing fully | Stages partial/failing |
|---|---|---|
| Exposed | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 | — |
| Reachable | 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12 | 7 (yard skill gate default bypass) |
| Executed | 1, 4, 5, 7, 8, 10, 11, 12 | 2 (capability fallback F-02), 3/6 (completion tick F-01), 9 (contractor spray F-03) |
| Effective | 1, 2, 3, 5, 7, 10, 11 | 4/6/8/9/12 (F-01, F-09, F-10, F-03) |
| Observable + recoverable | 2, 9, 11, 12 | 3, 4, 5, 6, 7, 8, 10 (machine notices without enabling tools, F-05) |
| Settled + durable | 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12 | 8 (resale basis F-09) |
| Repeatable + economical | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 | 12 (profitability not measured; physical understatement F-01) |

## Key callers confirmed by direct source search

- `applyMachineWear` → `engine/machinery-system.ts:232,249`; `engine/scheduler/index.ts:1597`; `tools/registry/machinery.ts:1344`; `engine/shop.ts`.
- `weatherWearMultiplier` → `engine/machinery-system.ts#workWeatherContext:97`; `engine/scheduler/index.ts:1578`.
- `breakdownHazard` / `rollBreakdown` → `engine/machinery-system.ts:204,220`.
- `machineGrounded` / `GROUNDED_CONDITION` → `tools/registry-work-order-activation.ts:118`; `engine/scheduler/machine-capability.ts:81`; `engine/scheduler/index.ts:1110`; `tools/registry-work-order-zones.ts:291`.
- `machineFuelBurnL` → `engine/machinery-system.ts:198`; `engine/scheduler/index.ts` via `workOrderFuelBurnL`; `tools/registry/machinery.ts:1353`; `tools/registry/machinery-logistics.ts` indirectly.
- `machineHoursUntilService` / `machineMaintenanceCostCents` → `tools/registry/machinery.ts:245-248, 672`; `engine/machinery-system.ts:1156-1164`; `engine/shop.ts:209,262`; `engine/observe-views.ts:1020`. `machineServiceOverdue` has **no callers**.
- `repairDowntimeDays` / `repairQuoteCents` / `repairNetNavCents` → `tools/registry/machinery-repair.ts:170,181,277`; `engine/shop.ts:262,271`; `engine/machinery-system.ts:1154`.
- `resaleValueAtCondition` / `realisticResaleValueCents` / `auctionRealisedGrossCents` / `auctionSettlement` → `tools/registry/machinery.ts:296, 622, 551`; `tools/registry/machinery-auction.ts:180, 224`; `tools/registry/quotes.ts:431, 447`; `engine/observe-views.ts:851`.
- `checkMachineConfigure` → `tools/registry/machinery-configure.ts:143`; `tools/registry-work-order-activation.ts:852`; `engine/scheduler/index.ts` via the shared binding verdict.
- `coldStartFailureRisk` / `machineColdExposureLossPct` → `engine/machinery-system.ts:182-185, 1097, 1103`.
- `applyCalibrationConsequences` → private, single caller `engine/machinery-system.ts:297`.
- `MACHINE_LAY_UP_COST_CENTS` / `applyMachineLayUp` / `runScheduledMaintenance` → `tools/registry/machinery-logistics.ts:28, 744-767`; `engine/machinery-system.ts:302, 307, 968, 990, 1139`.
- `dieselQuoteCentsPerL` → `tools/registry/machinery-logistics.ts:217`; `engine/machinery.ts:843`.
- `buildObservation` / `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` → `engine/observe.ts:1669`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER:26`; `engine/ledger.ts`; `engine/scoring.ts`; `engine/state/invariants.ts`.

## Duplicate registration / schema parity checks

- `TOOL_BY_NAME` construction throws on any duplicate tool name (`tools/registry.ts:432-441`); the machinery family contributes one entry each for `buy_machine`, `sell_machine`, `lease_machine`, `get_machinery_status`, `schedule_maintenance`, `configure_machine`, `refuel`, `calibrate_equipment`, `lay_up_machine`, `repair_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `hire_contractor`.
- `providerVisibleTools` excludes only `placeholder === true` (`:519-522`); none of the above are placeholders.
- `validateToolArgs` uses `validationInputSchema ?? inputSchema` (`runner/tool-validation.ts:54`); `normalizeToolArgKeys` mirrors snake_case aliases **after** validation (`runner/dispatcher.ts:1384-1389`), so provider-schema parity matters — see F-08.

## What source-only evidence cannot establish

1. That a dispatcher path accepts a specific tool call and reaches the handler without a harness or validation fault (**no runtime probe**).
2. That any fixed-seed 365-day run is profitable for this entity. Opening cash and prices are reachable by arithmetic, but economic viability requires an executed run and is reported **Not verifiable**.
3. That the second-season persistence claims hold under a live two-year execution; persistence is asserted from stored-field shapes and absolute-ordinal arithmetic only.
4. That a rejection never throws in a live dispatcher; the typed classification structure and batch rollback are source-verified, but no probe was run.

## Final verdicts

- **Overall: Partially functional**
- **Technical support: Partially functional**
- **Economic viability: Not verifiable (source-only; runtime not re-probed)**
- Ranked findings: 1 Critical, 3 High, 5 Medium, 2 Low.
