# Stage 9 — Winter lay-up and cold start

**Stage verdict:** Partially functional (`BDL-006`, `BDL-005`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `lay_up_machine` charges 8,500¢ once and stamps `laidUp` / `layUpRequested` / `layUpYearIndex` / `layUpDay` | `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968`; `tools/registry/machinery-logistics.ts#layUpToolEntry:704-810` (hand-written closed schema `machineId`) | `source-verified` | Executed | Pass |
| Night lay-up pass does not double-charge | `engine/machinery-system.ts#applyMachineLayUp:990-1057` skips already laid-up for the year (`:1002-1004`) and requires `layUpRequested` in `standard` (`:994-1001`) | `source-verified` | Settled | Pass |
| `machineColdExposureLossPct` caps at 8% per night and 6 nights/year | `engine/machinery.ts#machineColdExposureLossPct:1011-1028` (min(8,…)); `engine/machinery-system.ts:1098-1103` (`exposureCount >= 6 ? 0 : …`) | `source-verified` | Executed | Pass for tank-bearing machines |
| `coldStartFailureRisk` applies 0.25 summer-diesel-in-freeze penalty | `engine/machinery.ts#coldStartFailureRisk:998-1004`; called at `machinery-system.ts:182-185` for tank-bearing machines and `:1097` for cold exposure | `source-verified` | Effective | Partial — set has no tank |
| Cold exposure / cold-start never reach this set | `catalog/data/equipment.json:797` (`fuel_capacity_l: null`); `machinery-system.ts:1087` (`if (machine.fuelTankL === undefined) return machine`); `coldRisk` requires `fuelTankL > 0` (`:182-185`) | `source-verified` | Effective | **Fail — `BDL-005` (High)** |
| Laid-up set cannot be hitched without an activation path | `laidUp` read only by observe/alerts (`observe-alerts.ts:931-938`, `observe-views.ts:1211`); **no** `laidUp` check in `machineCapabilityVerdict`, activation or capacity | `source-verified` | Reachable | **Fail — `BDL-006` (High)** |
| Un-lay-up and cold-start retry are real non-destructive transitions | no `unlay_machine` / `un_lay_up` tool in `TOOL_REGISTRY`; `coldStartRiskPct` is set but no retry tool consumes it | `source-verified` | Recoverable | **Fail — `BDL-006`** |

## Full end-to-end trace

- **Public tool / exact schema:** `lay_up_machine` (action `lay_up_machine`, phase M/A/E, hand-written closed schema `{ machineId }`, `additionalProperties: false`); `refuel` (schema `litres`, `grade`, `machineId`, `source`) is the disclosed enabling tool for the cold-start alert; there is no un-lay tool.
- **Registration / availability predicate:** `layUpToolEntry` spread once via `machineryToolEntries` (`tools/registry/machinery.ts:841`); `refuelToolEntry` at `:1506`; both provider-visible; no state predicate.
- **Handler:** `lay_up_machine.invoke` checks machine, duplicate lay-up, cash, posts `repairs`/`cash` ledger entry, stamps protective seam and a unique notice (`core/ids.ts#uniqueNoticeId`).
- **Engine mutation:** machine `laidUp`, `layUpYearIndex`, `layUpDay`, `layUpRequested` persisted; night pass suppresses odometer/cold-soak for laid machines and posts the 8,500¢ only if the tool did not already.
- **Scheduler / Night caller:** `createMachinerySystem.run` night branch calls `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure` (`:304-309`); freeze predicate `isFreezingSeason` (`machinery.ts:939-944`).
- **Persisted state + invariants:** `laidUp`, `layUpYearIndex`, `lastColdExposureDay`, `coldExposureCount`, `coldStartRiskPct` on `MachineState`; condition write routed through `withRecomputedResale`; invariants bound condition and resale.
- **Observation / alert:** `MACHINE_LAID_UP` notice, `machine:laid_up` and `machine:cold_start` alerts (enabling tools `lay_up_machine` / `refuel`); `get_machinery_status` reports `laidUp` (`:282`).
- **Ledger / NAV settlement:** one 8,500¢ posting at lay-up; no NAV credit for the protective state itself; condition preserved for scoring through `resaleValueCents`.
- **Callers / rollback / duplicates / units:** `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `INSUFFICIENT_FUNDS` non-destructive; cost is a state constant, not caller-supplied; exposure loss capped 8% and 6 nights. Source-only.

## Finding references

- `BDL-006` — laid-up set still hitchable; no un-lay-up transition (High).
- `BDL-005` — set outside cold exposure/start regime (High).
