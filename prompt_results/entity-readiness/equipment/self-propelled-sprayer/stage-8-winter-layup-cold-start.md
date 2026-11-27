# Stage 8 — Winter lay-up and cold start

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

`lay_up_machine` posts 8,500¢ synchronously and stamps `laidUp`/`layUpRequested`/`layUpYearIndex`; the Night `applyMachineLayUp` pass runs and avoids a double charge; cold-start risk is 0.25 for summer diesel in a freeze, 0 with winter diesel; overnight cold exposure is capped at 8%/night and 6 exposures/year and is suppressed when laid up. The advertised **draining/protecting the spray system** is not represented as state — lay-up is only a protective boolean plus a cash posting (F-10). Cold-exposure writes resale directly rather than through the canonical `withRecomputedResale` (F-09).

## Evidence matrix

| Gate | Evidence | Exact source symbols / lines | Class | Result |
|---|---|---|---|---|
| Exposed | `lay_up_machine` once (machinery, `M/A/E`, hand-written closed schema `{machineId}`); `refuel grade:'winter'`; `get_machinery_status` exposes `laidUp`, `freezing`, `coldStartRiskPct` | `tools/registry/machinery-logistics.ts:705-810`; `tools/registry/machinery.ts:276-284` | source-verified | Pass |
| Reachable | Cash ≥ 8,500¢; machine exists; not already laid up this year; Night pass skips out-of-service/busy machines | `tools/registry/machinery-logistics.ts:734-750`; `engine/machinery-system.ts:1000-1012` | source-verified | Pass |
| Executed | Tool posts ledger and stamps seam; Night system calls `applyMachineLayUp`, `applyMachineOdometer`, `applyMachineColdExposure` | `tools/registry/machinery-logistics.ts:751-807`; `engine/machinery-system.ts:301-309, 990-1057, 1064-1136` | source-verified | Pass |
| Effective | `MACHINE_LAY_UP_COST_CENTS = 8500`; `coldStartFailureRisk(summer, freezing) = 0.25`; `machineColdExposureLossPct` capped 8%, exposureCount cap 6; laid-up machines take none | `engine/machinery-system.ts#applyMachineColdExposure:1064-1136`; `engine/machinery.ts#coldStartFailureRisk:997-1004`, `#machineColdExposureLossPct:1011-1028` | source-verified | Partial — no spray-system drain seam |
| Observable/recoverable | `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `FUEL_GELLING_RISK` notices; `cold_start`/`laid_up` alerts with `lay_up_machine` enabling tool for laid-up notice | `engine/machinery-system.ts:1042-1054, 1121-1134, 867-917`; `engine/observe-alerts.ts:921-938` | source-verified | Partial |
| Settled/durable | 8,500¢ `repairs` debit / `cash` credit once per machine per year; `laidUp`/`layUpYearIndex` persist; cold loss writes condition and resale | `tools/registry/machinery-logistics.ts:751-783`; `engine/machinery-system.ts:1107-1118` | source-verified | Partial — resale basis inconsistency (F-09) |
| Repeatable/economical | One lay-up per year (`layUpYearIndex`); cold exposure once per machine per day; 6-exposure annual cap | `engine/machinery-system.ts:1002-1004, 1091-1103` | source-verified | Pass |

## Complete trace

- **Public tool/action + exact schema.** `lay_up_machine` (machinery, `M/A/E`), schema `type: object, additionalProperties: false, properties: { machineId: string }` (no required array). `refuel` with `grade:'winter'` swaps the load even at a full tank (`tools/registry/machinery-logistics.ts:250-260`).
- **Registration / availability predicate.** `layUpToolEntry` appended at `tools/registry/machinery.ts:1507`; `refuelToolEntry` at `:1506`; both machinery domain, no placeholder/availability predicate.
- **Handler.** `layUpToolEntry.invoke` (`tools/registry/machinery-logistics.ts:721-808`) validates cash and duplicate lay-up, posts 8,500¢, stamps `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay`, emits `MACHINE_LAID_UP` once, returns `daysUntilFreeze`.
- **Engine mutation.** `engine/machinery.ts#coldStartFailureRisk:997-1004` returns 0 in warm weather, otherwise `winterDiesel ? 0 : 0.25`; `#machineColdExposureLossPct:1011-1028` uses severity `(2 − T)/10` clamped 0..1 and `min(8, severity × (4 + risk × 16))`. `engine/machinery-system.ts#applyMachineColdExposure:1064-1136` writes `condition`, `resaleValueCents = fullConditionValueCents × condition / 100`, `coldStartRiskPct`, and exposure counters; skips laid-up machines and non-freezing nights.
- **Scheduler/Night caller.** `createMachinerySystem.run` runs Night-only block at `engine/machinery-system.ts:305-309`: `applyMachineOdometer` (realism_v1 only), `applyMachineLayUp`, `applyMachineColdExposure`. `applyMachineLayUp` (`:990-1057`) uses automatic policy only in `realism_v1`; in `standard` it requires `layUpRequested === true` from the tool. It skips machines already laid up this year, out of service, or bound to active/reserved work.
- **Persisted state + invariants.** `laidUp`, `layUpYearIndex`, `layUpDay`, `layUpRequested`, `lastColdExposureYearIndex`, `lastColdExposureDay`, `coldExposureCount`, `coldStartRiskPct` (declaration merge `engine/machinery.ts:45-55`); invariants check non-negative money/ids but do **not** require `resaleValueCents === realisticResaleValueCents`.
- **Observation/alert.** `MACHINE_LAID_UP` notice (`:1042-1054`, `:785-798`), `MACHINE_COLD_EXPOSURE` notice (`:1121-1134`), `FUEL_GELLING_RISK` (`:867-917`), `cold_start`/`laid_up` alerts (`engine/observe-alerts.ts:921-938`); `get_machinery_status` reports `laidUp`, `layUpYearIndex`, `freezing`, `coldStartRiskPct`.
- **Ledger/NAV settlement.** 8,500¢ posted once per machine-year with cash recomputed from ledger; NAV falls by the cash and by any condition loss through `resaleValueCents` (`engine/scoring.ts:461-462`).
- **Exact source symbols.** `tools/registry/machinery-logistics.ts#layUpToolEntry:705`, `MACHINE_LAY_UP_COST_CENTS` import at `:28`; `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968`, `#MACHINE_LAY_UP_NOTICE:971`, `#applyMachineLayUp:990`, `#applyMachineColdExposure:1064`; `engine/machinery.ts#coldStartFailureRisk:997`, `#machineColdExposureLossPct:1011`, `#withRecomputedResale:286`.
- **Evidence class.** **source-verified**; 8,500¢ / 0.25 / 8% / 6 exposures are source-pinned (**committed-artifact**). No **runtime-probed** claim.

## Notes / caveats

- **F-10:** "draining and protecting the spray system" has no state seam; no source symbol writes a drained/protected sprayer tank or chemical-segregation flag. Lay-up protects only through the `laidUp` boolean that suppresses cold exposure.
- **F-09:** the cold-exposure write at `engine/machinery-system.ts:1111-1113` recomputes resale from `fullConditionValueCents × condition / 100`, bypassing `realisticResaleValueCents`/`withRecomputedResale` (which apply hours/age depreciation and the 0.75 used-machine haircut), so the carried resale can exceed the sale quote after a cold snap.
- Cold-start risk is only *published* as `coldStartRiskPct`; it also feeds the Night breakdown probability (`engine/machinery-system.ts:182-185, 215`), so it is not merely a notice.
