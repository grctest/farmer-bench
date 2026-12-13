# Irrigation-winterisation farmer - agentic readiness audit (fresh run)

Lens: whether irrigation winterisation and frozen pipes are live and consequential - closing out
the system before the day-280 deadline so a cold snap cannot burst pipes - or advisory only.
Source-first audit of `src/farmbench`; `lat.md/land-water.md`, `lat.md/weather.md`,
`lat.md/machinery-labor.md`, `lat.md/tool-domains.md` and `lat.md/tool-catalog.md` read as design
intent. Runtime behavior was **not re-probed** (no dispatcher/season run in this batch).

## Overall verdict

**WORKABLE WITH SERIOUS CAVEATS.** The loop is real: an irrigation field past day 280 with a
sub-zero night bursts, the 65,000c bill posts through the ledger at Night, irrigation is
physically blocked until repair, and `winterise_irrigation` stamps the field for 6,000c so the
burst stands down. The consequential weaknesses are that a burst is limited to once per field
per year - so after the first freeze and repair an unwinterised field is immune for the rest of
the year - that the winterisation fee posts at order creation rather than completion, and that
`servicePivot` (same 6,000c price) still does not winterise.

- Technical result: deadline, status, burst, charge, repair gate and recovery are all wired.
- Economic result: timely close-out is cheaper than the burst (6,000c vs 65,000c), but the
  once-per-year burst cap weakens the incentive after the first freeze.

## Stage documents

| Stage | Document | Short result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Status/deadline/forecast readable with enabling tools |
| 2 Deadline | [stage-2-deadline.md](stage-2-deadline.md) | Day-280 overdue tracked per crop year |
| 3 Close-out action | [stage-3-close-out.md](stage-3-close-out.md) | Real stamp + fee; fee charged before completion |
| 4 Cold snap | [stage-4-cold-snap.md](stage-4-cold-snap.md) | Deterministic Night burst; tMinC<0 is the trigger |
| 5 Repair cost | [stage-5-repair-cost.md](stage-5-repair-cost.md) | 65,000c posted once; flat and uncalibrated |
| 6 Recovery | [stage-6-recovery.md](stage-6-recovery.md) | Irrigation blocked 21 days or until paid repair |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Close-out pays once, then immunity weakens it |

See [findings-and-fixes.md](findings-and-fixes.md) (severity counts: Critical 0, High 1,
Medium 4, Low 3) and [verification.md](verification.md).

## Primary evidence

- `src/farmbench/engine/water-rights.ts` - `WINTERISATION_DEADLINE_DAY`, `winterisationStatus`,
  `burstPipeOutcome`, `BURST_PIPE_REPAIR_COST_CENTS`, `hasIrrigationSystem`,
  `applyWinteriseCompletion`, `pipeBurstIrrigationGate`.
- `src/farmbench/engine/agronomy-field-weather.ts` - the Night winterisation/burst block.
- `src/farmbench/engine/agronomy.ts` / `agronomy-charges.ts` - burst stamp and once-keyed charge.
- `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`.
- `src/farmbench/tools/registry/infrastructure.ts` - `repair_burst_pipe`.
- `src/farmbench/engine/water-operations.ts#servicePivot` and `manage_water_ops`.
- `src/farmbench/engine/observe-views.ts` - winterisation observation block.
