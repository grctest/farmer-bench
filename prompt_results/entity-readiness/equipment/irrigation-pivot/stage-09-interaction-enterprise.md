# Stage 9 - Interaction with the enterprise it serves

## Stage question

Does `irrigate_run` change the field water balance consumed by the crop yield path; is a run gated by field capacity and wilting point rather than free; is `hire_contractor` a genuine fallback when the pivot is out of service; and can no yield benefit appear from an irrigation order that never ran?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Irrigation adds retained mm to soil | `src/farmbench/engine/water-rights.ts:1764-1769` | source-verified | Confirmed |
| Saturated soil refused | `water-rights.ts:690-700` | source-verified | Confirmed |
| Bare field below wilting refused | `water-rights.ts:702-718` | source-verified | Confirmed |
| Live water-stress yield uses `etDeficitYieldFactor` | `src/farmbench/engine/agronomy.ts:230-238`; `yield.ts:308` | source-verified | Confirmed |
| `waterStressFactor` is advisory only | `src/farmbench/engine/yield.ts:90-99`; `agronomy.ts:185` | source-verified | **Prompt drift (Low)** |
| Contractor fallback exists | `hire_contractor` tool; `src/farmbench/engine/equipment-acquisition.ts#contractorHireCents` | source-verified | Confirmed |
| Failed irrigation does not mint yield | `applyIrrigateCompletion` returns without adding water on a blocked gate (`:1616-1631`, `:1720`) | source-verified | Confirmed |

## Full trace

1. **Public tools** - `irrigate_field`, `hire_contractor`.
2. **Schema** - `fieldId`, `mm`, `machineId`.
3. **Handler** - order gates then completion.
4. **Engine mutation** - soil water, permit usage, energy.
5. **Scheduler/Night** - completion through `crop-completion.ts:1695`.
6. **Observation** - field status and capacity-clamp notice.
7. **Ledger/NAV** - electricity expense; contractor fee.
8. **Invariants** - soil water bounded by field capacity.

## Source-verified specifics and gaps

- The live yield path is `etDeficitYieldFactor` over `WATER_STRESS_KY`, not `waterStressFactor` (which is an advisory calculator with no production caller). The prompt names the legacy helper; this is prompt drift, not a broken loop.
- A blocked order (burst, saturated, no right, no capacity) leaves soil water unchanged, so no yield can appear from an order that never ran.
- `hire_contractor` is a real fallback, subject to `externalLaborAllowed`.
