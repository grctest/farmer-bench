# Stage 4 — Delivery

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

What accepted jobs and contractor work orders actually execute: field effects, qualified resources, machine/fuel/wear postings, timeliness and Night callers; distinguish immediate hire_contractor use, future bookings and revenue-only accept_custom_job.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/machinery.ts#hire_contractor` | registered M/A/E; immediate operation binds resources | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#hire_contractor` | operation/service/acres/startDay/grade keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | dispatch validation before handler | source-verified |
| Handler | `src/farmbench/tools/registry/machinery.ts#hire_contractor` | immediate branch creates work order; future branch creates scheduled item | source-verified |
| Engine mutation | `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` | field effect exists but is only called by the unwired settlement helper | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Night composer does not include contractor booking settlement | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | bound field work orders complete into stands/lots | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | paused orders and enabling tools surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/machinery.ts#applyMachineWear / #machineFuelBurnL` | wear and fuel derived from executed work | source-verified |

## Positive path

Immediate contractor work orders follow the normal work-order completion path with machine/operator binding, wear and fuel; cancel_contractor_booking charges a stated penalty on locked items.

## Negative / guard path

Future bookings execute nothing: contractorBookingFieldEffect has no live caller. accept_custom_job pays without any field effect (V26-03).

## Exact citations

- `src/farmbench/tools/registry/machinery.ts#hire_contractor`
- `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect`
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
- `src/farmbench/engine/machinery.ts#machineFuelBurnL`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V26-01 | High | no Night booking caller. |
| V26-03 | Medium | revenue without production order. |
