# Stage 8 — Winter lay-up and cold start

**Stage verdict:** Partially functional. Lay-up cost and cold-exposure clocks are live and persisted, but the status cold-start readout is inverted and cold exposure bypasses the canonical resale basis. All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `lay_up_machine` posts 8,500¢ and stamps protective seam | `tools/registry/machinery-logistics.ts#layUpToolEntry:705-810`: cost check `:744-750`, ledger `:751-767`, `laidUp`/`layUpRequested`/`layUpYearIndex` `:768-775`, `MACHINE_LAY_UP_NOTICE` `:785-798`; `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968` | `source-verified` | Executed / Settled | Pass — one `repairs`/`cash` posting, `ALREADY_LAID_UP` guard prevents repeat in-year |
| `applyMachineLayUp` invoked by the machinery system at Night | `engine/machinery-system.ts:305-309` (`applyMachineLayUp(next, clock)`), implementation `:990-1057`; standard requires `layUpRequested` `:994-997`, already-laid-up skip `:1002-1004` | `source-verified` | Executive | Pass — for the public tool path the Night pass is idempotent (no second charge) |
| Cold start with summer diesel in a freeze carries `coldStartFailureRisk` 0.25 | `engine/machinery.ts#coldStartFailureRisk:998-1004`; applied in `machinery-system.ts:182-185` (`coldRisk`) and added to breakdown probability `:215` (cap 0.6 `:216`); notice `FUEL_GELLING_RISK` `:867-917` | `source-verified` | Effective / Observable | Pass in engine; **status readout inverted** at `tools/registry/machinery.ts:279-281` (`coldStartFailureRisk(machine.winterDiesel !== true, freezing)`) → `CC7-003` (High) |
| `machineColdExposureLossPct` up to 8%/night, at most 6 exposures/year, persisted | `engine/machinery.ts#machineColdExposureLossPct:1011-1028` (`Math.min(8, severity × (4 + risk×16))`); `engine/machinery-system.ts#applyMachineColdExposure:1064-1136` (`exposureCount >= 6 ? 0` `:1103`, stamps `lastColdExposureYearIndex`/`Day`/`coldExposureCount` `:1115-1117`) | `source-verified` | Effective / Durable | Pass for the clock/cap |
| Cold exposure uses canonical condition-write site | `machinery-system.ts:1107-1114` writes `condition` and `resaleValueCents = fullConditionValueCents × condition / 100` directly, bypassing `withRecomputedResale`/`realisticResaleValueCents` | `source-verified` | Settled | Partial — `CC7-006` (Medium): NAV basis drifts (haircut/age not re-applied) after a cold event |
| `lay_up_machine` schema parity | `tools/registry/machinery-logistics.ts:714-720` explicit schema admits only `machineId`; handler reads `machineId`/`machine_id` (`:723`) | `source-verified` | Exposed | Partial — `CC7-008` (Low) |

## Full end-to-end trace

- **Public tool / exact schema:** `lay_up_machine` (`action: lay_up_machine`, `phase: M/A/E`, explicit closed schema `{machineId}`); `refuel` with `grade:'winter'` (stage 5) sets `winterDiesel`; `calibrate_equipment` unrelated.
- **Registration / availability predicate:** `layUpToolEntry` spliced once at `tools/registry/machinery.ts:1507`; uniqueness at `tools/registry.ts:432-441`; no availability predicate.
- **Handler:** `layUpToolEntry.invoke` checks machine id, in-year lay-up, cash, posts ledger, stamps `laidUp`/`layUpRequested`.
- **Engine mutation:** `applyMachineLayUp` stamps `laidUp`, `layUpYearIndex`, `layUpDay`; `applyMachineColdExposure` reduces condition/resale and increments exposure counters; `applyMachineWear` uses `COLD_WEAR_MULTIPLIER=2` (`machinery-system.ts:218`).
- **Scheduler / Night caller:** both appliers run only when `clock.phase === 'night'` (`machinery-system.ts:305-309`); delivery notices at `:312-314`.
- **Persisted state + invariants:** `machine.laidUp`, `layUpYearIndex`, `layUpRequested`, `coldStartRiskPct`, `lastColdExposureYearIndex`, `lastColdExposureDay`, `coldExposureCount`; `assertConditions` bounds condition (`invariants-extra.ts:662-668`).
- **Observation / alert:** `NOTICE-LAY-UP-TOOL`, `MACHINE_LAID_UP`, `NOTICE-COLD-EXPOSURE`, `FUEL_GELLING_RISK`; status exposes `laidUp`, `layUpYearIndex`, `layUpDay`, `coldStartRiskPct` (`tools/registry/machinery.ts:279-284`) — inverted value at `:281`.
- **Ledger / NAV settlement:** lay-up posts `repairs`/`cash` once; cold exposure reduces `resaleValueCents` directly (no ledger leg) and thus NAV via `engine/scoring.ts:461-462`.
- **Callers / rollback / duplicates / units:** `coldStartFailureRisk` has two live callers (system + status), one of which passes the wrong boolean; `machineColdExposureLossPct` has one caller; rejection paths leave state unchanged; risk values bounded.

## Finding references

- `CC7-003` — inverted cold-start risk readout in `get_machinery_status` (High).
- `CC7-006` — cold exposure bypasses canonical resale recomputation (Medium).
- `CC7-008` — `lay_up_machine` schema omits the `machine_id` alias (Low).
