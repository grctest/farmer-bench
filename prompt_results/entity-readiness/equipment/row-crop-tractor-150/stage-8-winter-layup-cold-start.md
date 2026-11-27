# Stage 8 — Winter lay-up and cold start

**Stage verdict:** Partially functional. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` 8500¢ | `tools/registry/machinery-logistics.ts#layUpToolEntry:705-810` (post `:751-767`); `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968` | `source-verified` | Effective / Settled | Pass — `repairs`/`cash` once, guarded by `ALREADY_LAID_UP`/`INSUFFICIENT_FUNDS` |
| `applyMachineLayUp` invoked by the machinery system at Night | `machinery-system.ts:305-309` calls `applyMachineLayUp`; implementation `:990-1057` | `source-verified` | Executed | Pass — in `standard` only machines with `layUpRequested` are laid up; the public tool stamps it |
| Cold start with summer diesel in freeze carries `coldStartFailureRisk` 0.25 | `engine/machinery.ts#coldStartFailureRisk:997-1004` (freezing + summer fuel → 0.25); `machinery-system.ts:181-185` (tick stamps `coldStartRiskPct`) | `source-verified` | Effective | Pass in engine; **observation inverted** (`RC150-002`) |
| `machineColdExposureLossPct` up to 8%/night, at most 6 exposures/year | `engine/machinery.ts#machineColdExposureLossPct:1011-1028`; `machinery-system.ts#applyMachineColdExposure:1064-1136` (`exposureCount >= 6 → 0` at `:1103`) | `source-verified` | Effective | Pass — writes persisted condition/resale/counters |
| Laid-up machine protected from cold soak | `machinery-system.ts:1088-1090` | `source-verified` | Effective | Pass |
| Cold-exposure write bypasses canonical resale write | `machinery-system.ts:1107-1118` writes `condition` + `resaleValueCents` directly instead of `withRecomputedResale` (`machinery.ts:286-298`) | `source-verified` | Settled | **Fail** (Low) (`RC150-013`) |
| `lay_up_machine` schema omits `machine_id` alias | `machinery-logistics.ts:714-720` hand-written schema (`additionalProperties:false`, only `machineId`); `registry-types.ts#TOOL_ARG_ALIASES:213`, `#normalizeToolArgKeys:276-293`; dispatcher validates raw args at `dispatcher.ts:1169` before normalizing at `:1387` | `source-verified` | Observable/Executed | **Fail** (`RC150-012`) |

## Full end-to-end trace

- **Public tool / exact schema:** `lay_up_machine` (`action: lay_up_machine`, phase `M/A/E`, hand-written closed schema `{machineId: string}` only — `machinery-logistics.ts:714-720`); `get_machinery_status` exposes `laidUp`, `layUpYearIndex`, `layUpDay`, `coldStartRiskPct`, `winterDiesel`.
- **Registration / availability predicate:** `layUpToolEntry` once at `tools/registry/machinery.ts:1507`; no availability predicate; `inputSchema` hand-written so `registry.ts:403-405` keeps it verbatim and `tool-validation.ts:54` validates against it directly.
- **Handler:** `layUpToolEntry.invoke` `machinery-logistics.ts:721-808`; guard `:734-750`; ledger `:751-767`; stamp `:768-775`; notice `:785-798`.
- **Engine mutation:** sets `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay`; `applyMachineColdExposure` decrements `condition`/`resaleValueCents`, increments `coldExposureCount`, stamps `lastColdExposureDay/YearIndex`, sets `coldStartRiskPct`.
- **Scheduler / Night caller:** `createMachinerySystem.run` Night branch `machinery-system.ts:305-309` → `applyMachineLayUp:990-1057`, `applyMachineColdExposure:1064-1136`, `applyMachineOdometer:973-988` (realism-only).
- **Persisted state + invariants:** `machine.laidUp/layUpRequested/layUpYearIndex/coldExposureCount/lastColdExposure*`, ledger rows; `assertStateInvariants` safe-integer money (`invariants.ts:896-905`); `uniqueNoticeId` dedupes cold-exposure notices (`core/ids.ts`).
- **Observation / alert:** `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `FUEL_GELLING_RISK` notices are **passive** (absent from `NOTICE_TOOL_BY_CODE`, `observe-alerts.ts:1495-1547`) (`RC150-007`); `get_machinery_status.coldStartRiskPct` inverted (`machinery.ts:279-281`).
- **Ledger / NAV settlement:** tool posts 8500¢ `repairs`/`cash` once; Night `applyMachineLayUp` skips already-laid machines (`machinery-system.ts:1002-1004`) so no double charge; cold-exposure NAV write bypasses the haircut basis (`RC150-013`).
- **Callers / rollback / duplicates / units:** `ALREADY_LAID_UP` and `INSUFFICIENT_FUNDS` non-destructive; cost is a constant; exposure count resets per year; `layUpYearIndex` prevents repeat charges.

## Finding references

- `RC150-002` — inverted cold-start readout (High).
- `RC150-012` — `machine_id` alias rejected before handler (Low).
- `RC150-013` — cold-exposure write bypasses canonical resale write (Low).
- `RC150-007` — lay-up/cold notices passive (Medium).
