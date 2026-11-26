# Stage 8 — Winter lay-up and cold start

**Gate result: Partial.** Lay-up charges 8,500¢ and persists an off-season stamp across the year boundary with a single-post guard; the cold-start and cold-exposure helpers are correctly capped (0.25 failure with summer diesel in a freeze, 8% loss/night, 6 nights/year). For a `bulk_tank` specifically, the cold-exposure and cold-start branches are unreachable because the tank has no fuel regime, so the lay-up fee buys protection against a loss the engine never applies.

## Evidence matrix

| Claim | Label | Exact source symbol (file:line) | Gate |
|---|---|---|---|
| `applyMachineLayUp` charges 8,500¢ and stamps `laidUp`/`layUpYearIndex`/`layUpDay` | source-verified | `src/farmbench/engine/machinery-system.ts:968-971`, `:990-1057`; tool `src/farmbench/tools/registry/machinery-logistics.ts:705-808` | Executed, Settled |
| No double-post when already laid up this year | source-verified | `machinery-system.ts:1002-1004`; `machinery-logistics.ts:734-743` | Settled |
| Off-season state persists across year boundary (`layUpYearIndex`) | source-verified | `machinery-system.ts:1034-1039` | Durable |
| `coldStartFailureRisk` = 0.25 with summer diesel in freeze, else 0 | source-verified | `src/farmbench/engine/machinery.ts:998-1004` | Effective — but unreachable for tank |
| `machineColdExposureLossPct` caps at 8%/night; 6 nights/year cap | source-verified | `machinery.ts:1011-1028`; `machinery-system.ts:1098-1103` | Effective — but unreachable for tank |
| Cold-exposure branch requires `machine.fuelTankL !== undefined` | source-verified | `machinery-system.ts:1086-1087`; cold risk gated on `fuelTankL > 0` `:182-185` | Effective — **fails for tank** |
| `lay_up_machine` closed schema omits `machine_id` alias handler accepts | source-verified | `machinery-logistics.ts:714-720` vs `:723` | Exposed — minor |
| Failed restart has actionable notice but no machine-bound recovery tool for a tank | source-verified | `machinery-system.ts:1124-1133` (notice text only) | Observable — partial |

## Full trace

**Public tool / exact schema.** `lay_up_machine` (`machinery-logistics.ts:705`, domain `machinery`, phase M/A/E, order 72.8) has a hand-written closed schema `{machineId: string}` (`:714-720`); handler accepts `machineId` or `machine_id`. `refuel` (`machinery-logistics.ts:185`) can put a machine into the fuel regime, but a bulk tank's catalog `fuel_capacity_l: null` (`equipment.json:878`) keeps `fuelCapacityFor` null (`machinery-system.ts:407-413`). `get_machinery_status` reports `laidUp`, `layUpYearIndex`, `layUpDay`, `inFuelRegime`, `coldStartRiskPct` (`machinery.ts:282-284`, `:260-281`).

**Registration / availability predicate.** Single `lay_up_machine` entry; registry uniqueness at `registry.ts:432-441`; no `available` predicate.

**Handler.** `lay_up_machine` checks duplicate lay-up and cash, posts `repairs`/`cash` via `postLedgerEntry`, sets `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay`, and emits `MACHINE_LAID_UP` notice (`machinery-logistics.ts:721-807`). The night pass `applyMachineLayUp` uses `layUpRequested` in `standard` and automatic freeze-window policy in `realism_v1` (`machinery-system.ts:990-1001`).

**Engine mutation.** Both lay-up paths stamp protective state; `applyMachineColdExposure` subtracts condition (and recomputes resale) only for machines in the fuel regime that are not laid up this year (`machinery-system.ts:1064-1136`). `coldStartFailureRisk` adds up to 0.25 to breakdown probability for fuelled machines in freezing conditions (`:182-185,215`). None of this touches `herd.tankTempC`.

**Scheduler / Night caller.** At night `createMachinerySystem` calls `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure` in sequence (`machinery-system.ts:304-309`), after `runScheduledMaintenance`.

**Persisted state + invariants.** `laidUp`, `layUpYearIndex`, `layUpDay`, `layUpRequested`, `coldExposureCount`, `lastColdExposure*` persist on the machine. `assertStateInvariants` checks integer/bounds but has no rule about lay-up vs cold exposure.

**Observation / alert.** `MACHINE_LAID_UP` notice; cold-exposure notice says "lay up before the freeze" (`machinery-system.ts:1124-1133`) but has no `enablingTool`; `get_machinery_status` reports `setupHint` for fuelling. For a tank, observation never warns that a winter ambient freeze would silently hold milk at a saleable temperature with the cooler unaffected — because cooling ignores machine lay-up entirely.

**Ledger / NAV settlement.** Lay-up posts `repairs` debit / `cash` credit once (`machinery-logistics.ts:751-783`). Cold exposure changes condition → resale → NAV via `fullConditionValueCents` (`machinery-system.ts:1107-1114`; `scoring.ts:461`).

**Evidence class:** `source-verified`; no `runtime-probed` evidence.

## Findings

- **BT-12 (Medium)** — cold-start/cold-exposure helpers are fuel-regime-only, so a bulk tank can never suffer or recover from them; paying 8,500¢ to lay it up protects nothing. Fix: drive cold exposure/start risk from the bound tank's temperature and environment (e.g. cooler off + freeze → tank/milk loss) rather than `fuelTankL`, and gate the lay-up benefit on that seam.
- **BT-09 (Medium, cross-stage)** — `lay_up_machine` schema omits the `machine_id` alias the handler reads. Fix: add `machine_id` to the hand-written schema.
- **BT-01 (Critical, cross-stage)** — winter ambient does not freeze milk into a silent saleable asset only because cooling lives outside the machine; once fixed, the lay-up seam must participate in the new coupling.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| BT-12 | A laid-up tank in a freeze has no cold-soak loss; an unlaid tank with cooler off loses condition/milk and raises an alert naming `lay_up_machine`. | Current: both laid and unlaid tanks are skipped by `applyMachineColdExposure` because `fuelTankL` is undefined, and the lay-up fee still posts. |
| Core lay-up | Lay up once: 8,500¢ posted once; second call and subsequent nights return `ALREADY_LAID_UP` and post nothing; state survives the year boundary with the year index. | Already holds in source. |
