# Stage 9 — Winter lay-up and cold start

**Stage verdict:** Partially functional. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `applyMachineLayUp` charges 8500¢ and changes stored state | `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968`, `#applyMachineLayUp:990-1057` (posting `:1012-1029`, stamp `:1030-1041`); tool `tools/registry/machinery-logistics.ts#layUpToolEntry:705-810` | `source-verified` | Executed / Settled | Pass — one `repairs`/`cash` posting, `laidUp`, `layUpYearIndex`, `layUpDay`, `layUpRequested` persisted; in `standard` only opted-in machines are laid up (`:994-998`) |
| Laid-up hoe cannot be hitched without activation path | `engine/scheduler/machine-capability.ts:74-104`; `engine/scheduler/capacity.ts:60-95`; `tools/registry-work-order-activation.ts:107-149,591-595`; `tools/registry/machinery-configure.ts:140-160` equivalent | `source-verified` | Reachable | **Fail** — `laidUp` appears only in lay-up/cold-exposure/status code, not in any binding or capacity gate; an 8500¢ fee buys cold-soak protection, not unavailability (`RH-006`) |
| Cold exposure cap 8%/night and 6 nights/year | `engine/machinery.ts#machineColdExposureLossPct:1011-1028` (8% cap `:1025`); `engine/machinery-system.ts#applyMachineColdExposure:1064-1136` (`exposureCount >= 6` at `:1098-1103`) | `source-verified` | Effective | Pass **only for machines in the fuel regime** (`:1087` returns unchanged when `fuelTankL` is undefined); a row hoe bought from the catalog has no tank (`RH-005`) |
| Cold-start 0.25 summer-diesel penalty | `engine/machinery.ts#coldStartFailureRisk:998-1004`; tick `engine/machinery-system.ts:181-185,215,250-252`; `refuel grade=winter` sets `winterDiesel` (`tools/registry/machinery-logistics.ts:303,391`) | `source-verified` | Effective | Pass — real 0.25 uplift in the breakdown roll and `FUEL_GELLING_RISK` notice |
| Un-lay-up and cold-start retry are real non-destructive transitions | repository search for `laidUp: false` / `layUpRequested: false` / un-lay tool: none | `source-verified` | Recoverable | **Fail** — no un-lay-up tool or clearing path; `layUpRequested` stays true and re-fires in the next year; winter-grade refuel is the only cold-start remedy (`RH-006`) |
| Status discloses lay-up and cold risk | `tools/registry/machinery.ts:276-286` (`laidUp`, `layUpYearIndex`, `coldStartRiskPct`); `engine/observe-alerts.ts:931` | `source-verified` / `committed-artifact` | Observable | Partial — status is correct except the inverted fallback (`RH-007`, `historical` ID from UT75-002) |

## Full end-to-end trace

- **Public tool / exact schema:** `lay_up_machine` (`action: lay_up_machine`, `phase: M/A/E`, **hand-written** schema `{type:'object', additionalProperties:false, properties:{machineId}}` at `tools/registry/machinery-logistics.ts:714-720`; the `machine_id` alias is rejected by validation before normalization — `RH-017`); `refuel` with `grade:'winter'`; `get_machinery_status`.
- **Registration / availability:** `layUpToolEntry` included once at `tools/registry/machinery.ts:841`; no state/phase predicate beyond M/A/E.
- **Handler:** tool posts 8500¢ immediately and stamps `laidUp: true` (`tools/registry/machinery-logistics.ts:744-807`); Night system repeats for `layUpRequested` machines and emits `MACHINE_LAID_UP` (`engine/machinery-system.ts:1000-1055`).
- **Engine mutation:** `applyEffects` posting, machine stamps, condition haircut on cold nights (`engine/machinery-system.ts:1107-1119`).
- **Scheduler / Night caller:** `applyMachineLayUp`, `applyMachineColdExposure`, `applyMachineOdometer` run when `clock.phase === 'night'` (`engine/machinery-system.ts:305-309`); no scheduler consumer of `laidUp`.
- **Persisted state + invariants:** `machine.laidUp`, `layUpYearIndex`, `layUpDay`, `layUpRequested`, `coldExposureCount`, `lastColdExposure*`, `condition`, `resaleValueCents`; invariants cover money/condition.
- **Observation / alert:** `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `FUEL_GELLING_RISK` notices (`engine/machinery-system.ts:867-917,1042-1054,1124-1135`); no `enablingTool` mapping for these codes (`engine/observe-alerts.ts:1495-1550`).
- **Ledger / NAV settlement:** `repairs` debit / `cash` credit once per lay-up (tool and Night share the year guard at `:734-743` / `:1002-1004`); condition loss reduces resale directly, so NAV falls.
- **Callers / rollback / duplicates / units:** `ALREADY_LAID_UP` and `INSUFFICIENT_FUNDS` reject without mutation; exposure loss capped at 8 and at six nights; no reverse transition.
- **Evidence class:** `source-verified` for all; `historical` only for the borrowed tractor finding ID `UT75-002`.

## Finding references

- `RH-006` — lay-up is not a work gate and has no un-lay-up transition (High).
- `RH-007` — inverted cold-start status readout (High).
- `RH-005` — hoe absent from the cold-exposure regime (High).
- `RH-017` — hand-written lay-up schema rejects alias (Low).
