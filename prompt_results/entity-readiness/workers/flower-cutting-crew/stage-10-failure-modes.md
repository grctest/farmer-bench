# Stage 10 - Failure modes and recovery

Question: for no worker, unqualified worker, no-show, over-shift, missing PPE, dangerous heat, dry/overdue cutter, rejected filing, refusal to pay and over-capacity cooler - is each rejection specific, non-destructive and recoverable, with no cash mint, no zero-hour cut and no stranded order, and does `assertStateInvariants` hold across every retry?

## Verdict

Not functional for the cut-specific guards. The harvest binding rejects cleanly, but the completion path converts crew/PPE/shift refusals into a successful cut, and heat has no synchronous consequence.

## Evidence matrix

| Forced guard | Authority / exact symbol | Evidence class | Observed behaviour |
| --- | --- | --- | --- |
| No worker available | `postFlowerCutLabour` returns reason (262-264); `crop-completion.ts:1610-1648` still completes with cash charge | source-verified | **Cut completes - FCC-03** |
| Unqualified worker | Not checked by `postFlowerCutLabour`; binding checks `machine_operator` only | source-verified | **Wrong specialty accepted - FCC-01/02** |
| No-show | No attendance roll on the cut or the crew window (`handHarvestCrewCovers` checks a booked window only) | source-verified | Not modelled for the cut |
| Over-shift hours | `withinOperatorDailyShiftCap` refuses posting; completion falls back | source-verified | **Cut completes - FCC-03** |
| Missing PPE | `flowerCutPPEStocked` refuses posting; completion falls back | source-verified | **Cut completes - FCC-03** |
| Dangerous heat | No synchronous roll; Night only (`labor-system.ts:797-810`) | source-verified | **No cut-time consequence - FCC-04** |
| Dry/overdue cutter | Machine condition/service gates the work order via `machineCapabilityVerdict`; refusal is specific | source-verified | Specific, non-destructive |
| Rejected labour filing | `file_labour_compliance` + `advanceLabourComplianceNight` penalty, bounded once per year | source-verified | Priced, recoverable |
| Refusing to pay payroll | `wagesPayableCents` persists; `payrollPenaltyNight` charges late pay | source-verified | Priced, recoverable |
| Over-capacity cooler | `hold_flowers` gates through `infrastructure-assets.ts#flowerCoolingGate` (`COOLING_REQUIRED`) and `#flowerCoolerCapacityGate` (`COOLER_FULL`), naming `build_structure`/`repair_structure` | source-verified | Specific, non-destructive |
| No cash mint | The fallback posts a balanced `labor`/`cash` entry; wages are accrued, not minted | source-verified | No mint; but a double labour charge (FCC-07) |
| Stranded queued order | Harvest returns `QUEUED` with activation and crew enabling tools when crew is missing | source-verified | Recoverable |
| Invariants across retry | `assertStateInvariants` runs at the tick boundary; `flowerCutLabour` has no dedicated invariant | source-verified | Hub holds, seam unvalidated (FCC-09) |

## Trace

The work-order layer is defensive: an unqualified operator is refused, a missing crew queues with enabling tools, and a full cooler refuses holding with a named remedy. The settlement layer is where the guards leak: `postFlowerCutLabour` returns `{state, reason}` for no worker, missing PPE, no rate or over-shift, but `applyFlowerHarvestCompletion` never inspects `reason`; it treats "no posting" as "owner path" and posts a cash charge, mints the lot and advances the cut. Repeating a cut in dangerous heat therefore has no injury consequence at the time, and the PPE/crew gates can only be enforced by luck (a worker whose shift band happens to allow the hours).

## Findings

- **FCC-03 (Critical)**, **FCC-04 (Medium)**, **FCC-01/FCC-02 (High)**, **FCC-09 (Low)**.

See [findings-and-fixes.md](./findings-and-fixes.md).
