# Stage 8 — Winter lay-up and cold start (`grain_truck_25t`)

Verdict: **Partially functional**. Lay-up posts the exact 8,500¢ cost and stamps a protective seam consumed by the Night cold-exposure pass; cold-start risk and the 6-exposure/8%-per-night caps are live. The one gap is schema parity: the hand-written `lay_up_machine` schema omits the `machine_id` alias and the domain-advertised `dry_run` flag.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `MACHINE_LAY_UP_COST_CENTS = 8500` posted to `repairs`/`cash`; `lay_up_machine` stamps `layUpRequested` | Confirmed | source-verified | `engine/machinery-system.ts:968-971`; `tools/registry/machinery-logistics.ts:704-810` | Executed |
| `applyMachineLayUp` invoked by the machinery system at Night (standard requires opt-in) | Confirmed | source-verified | `engine/machinery-system.ts:301-314,990-1057` | Executed |
| `coldStartFailureRisk(summer, freeze) = 0.25` | Confirmed | source-verified | `engine/machinery.ts:997-1004`; `engine/machinery-system.ts:181-185,1097` | Effective |
| `machineColdExposureLossPct` capped at 8 per night, at most 6 exposures/year, persisted | Confirmed | source-verified | `engine/machinery.ts:1011-1028`; `engine/machinery-system.ts:1064-1136` | Effective |
| Feb–Apr spring-axle frost restriction enforced during cold months | **Gap (GT-002)** | source-verified | `engine/calibrated-livestock.ts:476-489` (no caller) | Effective |
| `lay_up_machine` closed schema omits `machine_id` and `dry_run` | Gap (GT-008) | source-verified | `tools/registry/machinery-logistics.ts:714-720`; `tools/registry.ts:615-629` | Exposed |

## Full trace

**Public tool / action + exact schema.** `lay_up_machine` (`tools/registry/machinery-logistics.ts:705-810`, domain `machinery`, action `lay_up_machine`, `phase:'M/A/E'`). Its hand-written closed schema is `{ machineId: string, additionalProperties:false }` (`:714-720`), while the fallback JSON advertises `machineId`, `machine_id`, `daysUntilFreeze`, `fuelLitres` and the machinery domain injects `dry_run` into the provider view (`registry.ts:615-629`). `refuel grade:'winter'` (`machinery-logistics.ts:206-213,246-260`) is the cold-start mitigation.

**Registration / availability predicate.** `layUpToolEntry` is imported once into `machineryToolEntries` (`tools/registry/machinery.ts:72-77,180`); no duplicate; no hidden availability predicate.

**Handler → engine mutation.** The tool rejects an already-laid-up machine and insufficient cash (`:734-750`), posts the exact 8,500¢ to `repairs`/`cash` (`:751-767`), and stamps `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay` plus a `MACHINE_LAID_UP` notice (`:768-799`). At Night, `applyMachineLayUp` (`:990-1057`) skips busy/out-of-service machines, posts the Night cost once per year when `layUpRequested` is set in `standard` (automatic in `realism_v1`), and re-stamps the seam; `applyMachineColdExposure` (`:1064-1136`) reads persisted `fuelTankL`, `laidUp`, `lastColdExposureYearIndex/Day`, `coldExposureCount` and `winterDiesel`, applies `machineColdExposureLossPct` up to 8 and zero after 6 exposures, decrements condition and resale and emits `MACHINE_COLD_EXPOSURE`.

**Scheduler / Night caller.** All three Night hooks are invoked from `createMachinerySystem.run` when `clock.phase === 'night'` (`engine/machinery-system.ts:301-314`); the machinery system is after `scheduler` in `CANONICAL_SYSTEM_ORDER` (`engine/tick.ts:26-43`).

**Persisted state + invariants.** `layUpRequested`, `laidUp`, `layUpYearIndex/Day`, `lastColdExposureYearIndex/Day`, `coldExposureCount`, `coldStartRiskPct` are declared machine seams (`engine/machinery.ts:45-55`; `engine/state/land-state.ts`), bounded by `invariants-foundation.ts:265-363` and the machine resale sweep at `invariants.ts:896-903`.

**Observation / alert.** `MACHINE_COLD_EXPOSURE` notice names `lay_up_machine` (`machinery-system.ts:1124-1134`); `machine:cold_start` and `machine:laid_up` alerts with enabling tools `refuel`/`lay_up_machine` (`engine/observe-alerts.ts:921-939`); `get_machinery_status` exposes `laidUp`, `layUpYearIndex`, `layUpDay`, `coldStartRiskPct`, `winterDiesel` (`machinery.ts:262,279-284`).

**Ledger / NAV settlement.** Lay-up posts `repairs` debit / `cash` credit once in the tool and again only at Night if not yet laid for the year (`applyMachineLayUp` checks `layUpYearIndex === clock.yearIndex`); cold exposure reduces condition and resale via the full-condition basis, which `scoring.ts:461-462` reads.

**Exact source symbols.** `tools/registry/machinery-logistics.ts:182-213,246-260,704-810`; `engine/machinery-system.ts:301-314,968-1057,1064-1136`; `engine/machinery.ts:45-55,939-944,997-1028`; `engine/calibrated-livestock.ts:476-489`; `engine/observe-alerts.ts:921-939`; `tools/registry.ts:615-629`; `engine/tick.ts:26-43`; `engine/scoring.ts:461-462`.

**Evidence class.** `source-verified` throughout. No runtime probe.

## Gate assessment

Exposed ~ (schema omits alias/dry_run) · Reachable ✓ · Executed ✓ · Effective ~ (spring-axle frost gate dead) · Observable+recoverable ✓ · Settled+durable ✓ · Repeatable ✓.
