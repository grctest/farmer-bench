# Stage 9 — Winter lay-up and cold start

**Stage verdict:** Partially functional (`LCS-007`, `LCS-008`, `LCS-011`, `LCS-014`). All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Lay-up charges 8500¢ and changes stored state | `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968`, `#applyMachineLayUp:990-1057` (`repairs`/`cash` post `:1012-1029`, stamps `laidUp`, `layUpYearIndex`, `layUpDay` `:1030-1041`); tool `machinery-logistics.ts#layUpToolEntry:705-810` (cash check `:744-750`, ledger `:751-767`, `laidUp`/`layUpRequested` stamps `:768-775`) | `source-verified` | Executed / Settled | Pass — standard lays up only machines with `layUpRequested`, so the public tool is the activation path |
| Laid-up machine cannot be hitched without an activation path | no `laidUp` check in `machineCapabilityVerdict` (`scheduler/machine-capability.ts:60-150`) or `activateWorkOrder` (`registry-work-order-activation.ts:107-149`); only cold-exposure protection reads `laidUp` (`machinery-system.ts:1002,1088`) | `source-verified` | Reachable | **Fail — `LCS-008`** |
| Un-lay-up retry is a real non-destructive transition | no code sets `laidUp:false` or clears `layUpRequested` anywhere in `src/farmbench`; `laidUp` refs are limited to machinery-system/logistics/observe | `source-verified` | Recoverable | **Fail — `LCS-008`** (notice-only protection; no reverse transition) |
| Cold exposure ≤8% per night, ≤6 nights/year | `engine/machinery.ts#machineColdExposureLossPct:1011-1028` (`Math.min(8, severity × (4 + risk×16))`); `machinery-system.ts#applyMachineColdExposure:1097-1118` (`exposureCount >= 6 ? 0 : loss`, once/day stamp `:1091-1096`) | `source-verified` | Effective / Durable | Pass for the loss math, but only for machines in the fuel regime (`fuelTankL !== undefined` at `:1087`) |
| Cold-start penalty 0.25 for summer diesel in freeze | `engine/machinery.ts#coldStartFailureRisk:998-1004`; applied to breakdown probability in `machinery-system.ts:182-185,215` and `FUEL_GELLING_RISK` notice `:867-917` | `source-verified` | Effective / Observable | Pass for the tractor; the spreader's catalog tank is `null` so it is out of regime until refuel invents one (`LCS-011`) |
| Cold exposure resale write uses canonical basis | `machinery-system.ts:1108-1113` writes `resaleValueCents = fullConditionValueCents × condition / 100` directly, bypassing `withRecomputedResale`/`realisticResaleValueCents` (0.75 haircut + hours); `scoring.ts:461-462` sums the stored value | `source-verified` | Settled | **Fail — `LCS-007`** (NAV overstated vs sale quote) |
| Status cold-start readout | `tools/registry/machinery.ts:279-281` passes `winterDiesel !== true`, the inverse of the engine predicate | `source-verified` | Observable | **Fail — `LCS-014`** |

## Full end-to-end trace

- **Public tool / action + exact schema:** `lay_up_machine` (`action lay_up_machine`, `M/A/E`, **hand-written** closed schema `{ machineId: string }` at `machinery-logistics.ts:714-720`); `refuel` (`grade:'winter'` is the cold-start recovery path); `get_machinery_status` (read `laidUp`, `coldStartRiskPct`, `freezing`).
- **Registration / availability predicate:** `layUpToolEntry` spread at `tools/registry/machinery.ts:842`; single entry, provider-visible, M/A/E.
- **Handler:** `layUpToolEntry.invoke:721-808`; `refuel:191-470` (winter swap `:250-260,290-304`).
- **Engine mutation:** `MACHINE_LAY_UP_COST_CENTS` posting (`machinery-logistics.ts:751-767`), `laidUp`/`layUpRequested` stamps (`:768-775`), Night `applyMachineLayUp` (`machinery-system.ts:990-1057`), `applyMachineColdExposure` (`:1064-1136`), `applyMachineOdometer` (`:973-988`, realism only).
- **Scheduler / Night caller:** all three lay-up/cold functions run only on the Night phase inside `createMachinerySystem.run` (`machinery-system.ts:301-309`).
- **Persisted state + invariants:** `machine.laidUp`, `layUpYearIndex`, `layUpDay`, `layUpRequested`, `coldExposureCount`, `lastColdExposureDay`, `coldStartRiskPct`, `winterDiesel`, `fuelTankL`; invariants `state/invariants-extra.ts#assertConditions`.
- **Observation / alert:** `MACHINE_LAID_UP` notice (`machinery-system.ts:1042-1054`), `LAY-UP-TOOL` notice (`machinery-logistics.ts:785-798`), `MACHINE_COLD_EXPOSURE` notice (`:1124-1134`), `FUEL_GELLING_RISK` (`:905-914`), `observe-alerts.ts:931` lay-up alert.
- **Ledger / NAV settlement:** 8500¢ `repairs` debit / `cash` credit once per machine per year (`machinery-system.ts:1012-1029`, tool `:751-767`); cold loss changes condition/resale but posts no cash; NAV machinery bucket `scoring.ts:461-462` reads the unhaircut write (`LCS-007`).
- **Exact source symbols / evidence class:** all `source-verified`; runtime `not re-probed`.
- **Callers / rollback / duplicates / economics:** `coldStartFailureRisk` has live callers (machinery-system, status, quotes); `machineColdExposureLossPct` live in Night pass; lay-up rejects insufficient cash without mutation; fee is a constant, not caller-controlled.

## Finding references

- `LCS-007` — cold-exposure resale write desyncs NAV (Medium).
- `LCS-008` — lay-up does not block hitching; no un-lay transition (Medium).
- `LCS-011` — null-capacity implement enters fuel/cold regime after refuel (Medium).
- `LCS-014` — inverted cold-start status readout (Medium).
