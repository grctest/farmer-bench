# Stage 4 — Decision reach

The probe's published band reaches a real decision: `schedule_irrigation` builds an irrigation work
order from the advised millimetres, and that order passes the same physical/permit gates as
`irrigate_field` before it is queued. There is no probe-only placeholder path.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Tool entry `schedule_irrigation` | `src/farmbench/tools/registry/crop-animal-expansion.ts:293-347` (phase `M/A/E`, domain `field_work`) | source-verified |
| Advice call | `crop-animal-expansion.ts:314-319` | source-verified |
| No-need rejection | `crop-animal-expansion.ts:320-326` (`NO_IRRIGATION_NEEDED`) | source-verified |
| Work-order creation | `createIrrigateWorkOrder` (`registry-work-orders.ts:2179`), called `crop-animal-expansion.ts:327-334` | source-verified |
| Shared gates | `assertIrrigationOrderGates` `field-work-irrigation-gates.ts:32-143` | source-verified |
| Feasibility gates | `checkIrrigationFeasibility` `water-rights.ts:640-771`: burst `655-670`, no right `671-684`, saturated `689-701`, below wilting `702-718`, acreage `719-730`, right volume `731-745`, well capacity `746-761` | source-verified |
| Setback gate | `fieldWaterSetbackCheck` (`field-work-irrigation-gates.ts:85-141`) | source-verified |
| Caller moisture is advisory only | `resolveWaterCallerInput` `water-rights.ts:1470-1524` (`moisture_reading_mm: 'advisory'`) | source-verified |

## Trace

- Public action: `schedule_irrigation { fieldId }`.
- Handler: advice → `createIrrigateWorkOrder` → `assertIrrigationOrderGates`.
- Engine mutation: queues a work order (`QUEUED`/`OK`) or returns a specific gate code; no water is
  applied at scheduling time.
- Scheduler/Night: the order is completed later by the scheduler; completion settles water
  (`crop-completion.ts:1695`).
- Persisted state/invariants: work order is a normal `irrigate_field` order, no private fields.
- Observation/alert: gate codes (`IRRIGATION_ASSET_FAILED`, `NO_WATER_RIGHT`, `SOIL_SATURATED`,
  `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`) with enabling tools.
- Ledger/NAV: no ledger at scheduling; settlement in stage 5.
- Evidence class: source-verified.

## Verdict

**Fully functional** for reach: a correct agent with cash, a probe, a field and a water right can
arrive at a real gated work order without hidden state or forged values. (The probe is an optional
noise reducer, not a prerequisite.)
