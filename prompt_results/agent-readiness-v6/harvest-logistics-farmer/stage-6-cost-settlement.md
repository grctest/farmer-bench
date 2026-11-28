# Stage 6 — Cost settlement (harvest-logistics farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Crew bookings, contractor expenses, scheduler fuel/wear, repair/downtime and harvested quantity/value reconcile to one ledger and NAV with no duplicate crew/fuel/wear charge.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| Crew expense | `harvest-logistics.ts#bookCustomCrew:167` | source-verified |
| Contractor Night settlement | `coop-system.ts#settleDueContractorBookings:886` | source-verified |
| Fuel / wear | `machinery.ts#machineFuelBurnL:1280` / `#applyMachineWear:232` | source-verified |
| Scheduler capacity | `scheduler/capacity.ts#capacityResourcesForState:193` | source-verified |
| Lot value | `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |

## Complete trace

- **Public tool/action & schema:** no dedicated settlement tool; costs arise from crew/hire actions and harvest completion.
- **Registration & availability:** `harvest-logistics.ts`/`machinery.ts`/`field-work.ts`.
- **Handler:** charges post at booking/execution; harvest completion creates the lot once.
- **Engine mutation:** ledger entries and inventory lots persist.
- **Scheduler/Night caller:** `settleDueContractorBookings` settles scheduled items; machinery Night applies wear/fuel once.
- **Persisted state/invariants:** unique IDs; no phantom slots from logistics records.
- **Observation/alert:** `get_financial_report` and observations reconcile costs.
- **Ledger/NAV settlement:** one posting per charge; NAV consumes persisted truth.
- **Exact source symbols:** `coop-system.ts#settleDueContractorBookings`, `machinery.ts#applyMachineWear`, `crop-completion.ts#applyCropWorkOrderCompletion`.

**No finding.** Immediate charges, deferred bookings and helper-only settlement are distinguished in source.
