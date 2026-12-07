# Stage 05 - Management practices: best and worst (sugar beet)

**Stage question:** Does the crop-scoped `beet_defoliator_lifter` gate harvest, do interventions change persisted state, and does a generic lifter bruise roots and raise tare rather than being accepted silently?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `plant_field`, `harvest_field`, order tools. |
| Reachable | Pass | source-verified | Capable machine bound at activation. |
| Executed | Pass | source-verified | Work orders bind and settle. |
| Effective | Pass | source-verified | Tare/depth/seedbed effects persist. |
| Observable & recoverable | Pass | source-verified | Paused orders report codes and costs. |
| Settled & durable | Pass | source-verified | Effect keyed by order id. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

- `beet_defoliator_lifter` is in `equipment.json:895-916` with `crop_scope:["sugar_beet"]`, capability `harvest`, 200 hp requirement.
- Scope enforcement: `machinery.ts:967` `headerCoversCrop` used at `registry-work-order-activation.ts:1442` and `registry-work-order-harvest.ts:424,806`.
- Generic lifter penalty: `crop-completion-harvest.ts:1150` adds 6 tare points when `crop.id === 'sugar_beet' && !lifterScoped`.
- Depth: `timing-curves.ts:770-773` sugar beet optimal 1 in, 0.25/in loss.
- Seedbed/down-force/spray/REI: `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`, `#sprayCoverageEfficacy`, `#reiEntryOutcome`.
- Recoverability: `scheduler/carry-over.ts#autoResumeDecision`, auto-cancel thresholds.

## End-to-end trace

1. **Tool** - `plant_field` / `harvest_field`.
2. **Schema** - machine + crop.
3. **Handler** - `registry-work-order-planting.ts#createPlantingWorkOrder`, `registry-work-order-harvest.ts#createHarvestWorkOrder`.
4. **Engine mutation** - `crop-completion.ts#applyCropWorkOrderCompletion`, `crop-completion-harvest.ts`.
5. **Scheduler/Night** - `activateOperationWorkOrder` capability check.
6. **Observation** - `get_work_orders`, notices.
7. **Ledger/NAV** - fuel/wear/labour.
8. **Invariants** - machine/field seams.

## Source-verified specifics

- A non-scoped lifter is not a free pass: it adds tare, which raises the quantity shrink (`quantityFactor = 1 - tare/100`, `crop-quality.ts:966`) and lowers value.
- Sugar beet depth tolerance is tight (optimal 1 in, 0.25/in loss) versus potato (optimal 4 in, 0.12/in).

## Gaps

- No probe of the crop-scope rejection.
- "Planter out of calibration" is modelled through population plausibility, not a dedicated dial.
