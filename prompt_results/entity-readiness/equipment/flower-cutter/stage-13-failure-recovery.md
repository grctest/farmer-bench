# Stage 13 — Failure modes and recovery (`flower_cutter`)

**Stage verdict: Partially functional (source-verified).**

| Failure | Code/source | Non-destructive | Recovery | Evidence |
|---|---|---|---|---|
| Lead not cleared | `LEAD_TIME_EXCEEDS_HORIZON` (`registry/machinery.ts:1000-1015`) | Yes | reorder earlier / `end_day` | source-verified |
| Out-of-scope crop | `UNSUPPORTED_CROP`/`CROP_SCOPE_MISMATCH` (`insurance.ts:147-153`; `machine-capability.ts:404-429`) | Yes | choose a scoped field | source-verified |
| Combine substitute | `IMPLEMENT_INCOMPATIBLE` "grain combine header cannot harvest ornamental flowers" (`machine-capability.ts:652-694`) | Yes | `configure_machine` the cutter | source-verified |
| Mud/frost/trafficability | pause with `advance_one_day`/`install_tile` (`scheduler/index.ts:830-850`; `work-windows.ts`) | Yes | advance/resume | source-verified |
| Rain on bloom / closed window | `flowerHarvestReady` refusal at completion (`flower-contract.ts:130-145`) | Yes | cut inside window | source-verified |
| Full cooler | `hold_flowers` capacity refusal (`storage.ts` via `storageCapacityAvailable`) | Yes | free capacity / alternative lot | source-verified |
| Missing/unqualified crew | `QUEUED` `HAND_HARVEST_CREW_REQUIRED` (`registry-work-order-harvest.ts:489-510`) | Yes | `manage_harvest` book crew | source-verified |
| Dry tractor tank | reserve draw/pause (`machinery.ts:1221-1241`) | Yes | `refuel_machine` | source-verified |
| Grounded cutter | `machineGrounded` pause (`machinery-system.ts:284-293`) | Yes | `repair_machine` | source-verified |
| Overdue service/cold start | service/cold gates (`machinery.ts:603-611,1307-1348`) | Yes | `schedule_maintenance`/`lay_up_machine` | source-verified |
| Rejected quote / sale | gate returns original state (`registry/machinery-repair.ts`, `registry/machinery.ts:1519-1533`) | Yes | retry with valid inputs | source-verified |

**Open gaps:** `cut_flowers` cannot be used as a distinct work-order operation (FC-01), so all flower cuts are phrased as `harvest`; crew is a booked custom crew rather than a qualified worker (FC-03); no cut-height setting (FC-04). No stranding or half-applied cut was found in source, but no runtime retry was executed.

**Regressions:** positive — every failure returns unchanged state with an enabling tool; negative — an acknowledged header mismatch still cannot turn a grain combine into a flower cutter.
