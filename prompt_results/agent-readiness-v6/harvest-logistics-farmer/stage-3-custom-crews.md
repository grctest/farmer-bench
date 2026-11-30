# Stage 3 — Custom crews

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `registry/harvest-logistics.ts#manage_harvest(crew):53-90`; `machinery.ts#hire_contractor` | one entry each, M/A/E | source-verified |
| Reachable | `cropId`/`acres`/`startDay`/`days` admitted; cash gate | crewId empty but harmless | source-verified |
| Executed | `engine/harvest-logistics.ts#bookCustomCrew:117-204`; `contractor-capacity.ts#bookContractor` | live postings | source-verified |
| Effective | `registry-work-order-harvest.ts#handHarvestCrewCovers:48-60,491` gates hand harvest | executable field work | source-verified |
| Observable | `SLOT_FULL`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED` | non-destructive | source-verified |
| Settled | contractor_expense/cash once; `coop-system.ts#settleDueContractorBookings` | source-verified |
| Repeatable | non-overlapping windows enforced | source-verified |

## Complete trace

`bookCustomCrew` writes a priced non-overlapping window and posts cash; the gate at `registry-work-order-harvest.ts:491` returns `QUEUED/HAND_HARVEST_CREW_REQUIRED` when no crew covers the hand-harvest day. Machine-harvest bookings stay advisory-only (residual). **V33-02 FIXED** re-verified.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`. Historical stage analysis above is retained; no runtime probe was run.
