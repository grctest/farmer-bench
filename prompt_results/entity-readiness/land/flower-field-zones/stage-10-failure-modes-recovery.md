# Stage 10 - Failure modes and recovery

**Stage question:** Is each guard (zone count, wrong crop, missing seed lot, not mature, cut counter, wet/frozen zone, bushel fallback, duplicate lot id, stale zone) a specific, non-destructive rejection with a disclosed next tool, and does `assertStateInvariants` hold?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (cooler gate missing - FFZ-01) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Zone count / yield / acres refusal is specific and non-destructive | `src/farmbench/engine/field-zones.ts#assertFieldZones` (72-171); `src/farmbench/tools/registry/advanced-systems.ts` (2557-2566) | source-verified | confirmed |
| Wrong crop seed lot is refused with product id detail | `src/farmbench/tools/registry-work-order-planting.ts` (1135-1150) | source-verified | confirmed |
| Missing seed lot is `UNKNOWN_ID` | same (1102-1107) | source-verified | confirmed |
| Occupied/not-mature/PHI/failed zone codes are specific | `src/farmbench/engine/crop-zones.ts#ZoneCropErrorCode` (130-149), `#harvestZone` (1258-1286), `#validateZonePlant` (347-360) | source-verified | confirmed |
| Cut counter over the expected cuts is refused | `#harvestZone` (1300-1307); `src/farmbench/engine/state/invariants.ts` (1063-1070) | source-verified | confirmed |
| Wet/frozen block keeps the order queued with a reason, not lost | `src/farmbench/engine/scheduler/carry-over.ts`; `src/farmbench/tools/registry-work-order-harvest.ts` (300+) | source-verified | confirmed |
| The flower cooler gate queues the whole-field cut but is absent from the zoned cut | `src/farmbench/engine/crop-completion.ts` (1442-1476); `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` (435); no call in `crop-zone-commit.ts` | source-verified | **FFZ-01** |
| Invariants validate stands, cutting state and zones | `src/farmbench/engine/state/invariants.ts` (1031-1070); `invariants-advanced-systems.ts` (228-262) | source-verified | confirmed |

## Trace

Failure paths return the unchanged state (or the queue-with-reason state) plus a code and enabling tool; invariants run at construction and each tick. The one asymmetry is the cooler gate: a whole-field flower harvest without a serviceable cooler is queued with `COOLING_REQUIRED`, while a zoned cut settles the lot.

## Gaps

- **FFZ-01:** zoned cut bypasses the cooler requirement.
