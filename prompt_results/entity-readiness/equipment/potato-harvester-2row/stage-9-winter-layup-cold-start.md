# Stage 9 — Winter lay-up and cold start

**Stage verdict:** Partially functional (`PH2-003`, `PH2-004`, `PH2-012`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `lay_up_machine` charges 8,500¢, stamps `laidUp`/`layUpYearIndex`/`layUpDay`, emits `MACHINE_LAID_UP` | `tools/registry/machinery-logistics.ts#layUpToolEntry:705-810` (cost `:744-767`, stamp `:768-775`); `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968`, `#MACHINE_LAY_UP_NOTICE:971`; night pass `#applyMachineLayUp:990-1057` | `source-verified` | Executed / Settled | Pass |
| Laid-up machine is protected from cold-soak loss | `engine/machinery-system.ts#applyMachineColdExposure:1064-1136` (skip `:1088-1090`) | `source-verified` | Effective | Pass |
| `machineColdExposureLossPct` caps 8%/night and 6 nights/year; `coldStartFailureRisk` applies 0.25 summer-diesel-in-freeze penalty | `engine/machinery.ts#machineColdExposureLossPct:1011-1028` (`Math.min(8, ...)`), `#coldStartFailureRisk:998-1004`; `machinery-system.ts:1097-1117` (`exposureCount >= 6 ? 0 : ...`) | `source-verified` | Effective | Pass |
| Laid-up machine cannot be hitched; un-lay-up and cold-start retry are real transitions | no `laidUp` check in `machine-capability.ts:68-220`, `registry-work-order-activation.ts`, or `scheduler/index.ts`; no tool clears `laidUp` (grep: only set in `registry/machinery-logistics.ts:771` and `machinery-system.ts:1036`) | `source-verified` | Reachable / Recoverable | **Fail — `PH2-003` (High)** |
| Cold-start risk is observable and unit-correct | `machinery.ts#get_machinery_status:279-281` inverts `winterDiesel` (`!== true`); `engine/observe-alerts.ts:922,927` compares fraction 0.25 against `>= 25` and displays `Math.round(...)` as percent | `source-verified` | Observable | **Fail — `PH2-004` (High)** |

## Full end-to-end trace

- **Public tool / exact schema:** `lay_up_machine` (action `lay_up_machine`, phase M/A/E, **hand-written** closed schema `{ machineId: string }` at `machinery-logistics.ts:714-720`); `refuel` with `grade:'winter'`; `get_machinery_status` exposes `laidUp`, `coldStartRiskPct`, `freezing`. No `unlay_machine` / `cold_start` tool exists.
- **Registration / availability predicate:** `layUpToolEntry` spread at `tools/registry/machinery.ts:841`; one registration; provider-visible. Standard runs lay up only on explicit request (`machinery-system.ts:990-1001`); realism_v1 auto-lays-up in freeze window.
- **Handler:** `lay_up_machine` guards duplicate lay-up and cash, posts ledger, stamps seam and notice.
- **Engine mutation:** night `applyMachineColdExposure` deducts condition and resale for unfrozen-season unstored machines in the fuel regime; `coldRisk` added to breakdown probability at `machinery-system.ts:182-217`.
- **Scheduler / Night caller:** night branch `machinery-system.ts:305-309` calls odometer, lay-up, cold exposure in order; `applyDeliveryNotices` after.
- **Persisted state + invariants:** `laidUp`, `layUpYearIndex`, `coldExposureCount`, `lastColdExposure*`, `condition`, `resaleValueCents`; invariants check condition/money bounds.
- **Observation / alert:** `machine:laid_up` and `machine:cold_start` alerts (`observe-alerts.ts:921-937`), `MACHINE_COLD_EXPOSURE`, `FUEL_GELLING_RISK`; cold-start alert is dead because of the unit mismatch.
- **Ledger / NAV settlement:** lay-up posts `repairs` debit / `cash` credit once per machine-year; cold exposure reduces resale NAV via `fullConditionValueCents × condition`.
- **Callers / rollback / duplicates / units:** `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `INSUFFICIENT_FUNDS` non-destructive; cold exposure dedupes per machine/day; source-only.

## Finding references

- `PH2-003` — laid-up machine remains hitchable, no un-lay transition (High).
- `PH2-004` — cold-start risk inversion and percent/fraction mismatch (High).
- `PH2-012` — invented fuel tank puts the trailed lifter into the cold regime (Low).
