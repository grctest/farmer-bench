# Audit: irrigation-winterisation farmer (v2)

**Verdict: Partially ready.** The deadline, status, close-out action, cold-snap trigger, $650 settlement and observation are all live and mostly well exposed. The core gap is stage 6: `applyBurstToField` is never called, so no field ever gets a `burstUntilDay` stamp — the physical irrigation gate and `repair_burst_pipe` tool are dead code, and a burst remains a notice plus a fee.

**Lens:** irrigation winterisation and frozen pipes; the edge is closing out before the deadline so a cold snap cannot burst pipes. Scope excludes water-rights allocation, crop irrigation scheduling and marketing.

**Method:** original source re-analysis; non-test `lat.md/*.md` + root `README.md` for intent. No source/lat.md changes, no live model provider. `bun` unavailable, so claims are source-verified; profit evidence is the committed reference artifact.

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Deadline](stage-2-deadline.md)
3. [Close-out action](stage-3-close-out-action.md)
4. [Cold snap](stage-4-cold-snap.md)
5. [Repair cost](stage-5-repair-cost.md)
6. [Recovery](stage-6-recovery.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/land-water.md#Irrigation hazards and frost` — winterisation deadline, burst outcome and the physical irrigation gate.
- `lat.md/weather.md#Daily weather`, `#Field weather` — cold snaps and freezing conditions.
- `lat.md/machinery-labor.md#Inputs and upkeep`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`.

## Key source symbols

`water-rights.ts#WINTERISATION_DEADLINE_DAY` (`src/farmbench/engine/water-rights.ts:561`), `#winterisationStatus` (:582), `#burstPipeOutcome` (:614), `#applyBurstToField` (:646, unwired), `#pipeBurstIrrigationGate` (:694), `#hasIrrigationSystem` (:715); `agronomy-field-weather.ts` cold-snap block (:158-199); `registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (:1308+); `registry/infrastructure.ts#repair_burst_pipe` (:364).

## Bottom line

**Works:** real year-scoped deadline/status; `winterise_irrigation` tool with no-machine auto-complete and machine/operator work-order path; deterministic cold-snap burst with a once-per-field-year notice; $650 balanced ledger posting and cash debit; deadline/status/freeze-risk fields in `buildObservation` plus `get_winterisation_status` and `repair_burst_pipe` tools; single price authority via `totalBurstRepairCostCents`.

**Broken for an agent:** `applyBurstToField` is never called, so irrigation is never physically gated and `repair_burst_pipe` always returns `NO_IRRIGATION_NEEDED`; `servicePivot` (named in the prompt as the close-out) is only uniformity maintenance and actually increases visibility to the burst check; no winterisation counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and fix order.
