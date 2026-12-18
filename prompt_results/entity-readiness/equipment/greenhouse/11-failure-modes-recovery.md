# Stage 11: Failure modes and recovery

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | specific codes emitted by `manage_greenhouse`, `repair_structure`, `sell_structure`, `protect_flood_assets` |
| Reachable | PASS | every failure has a named enabling tool or retry action |
| Executed | PASS | rejection branches return the untouched incoming `state` |
| Effective | PASS | recovery actions mutate the correct seam/asset |
| Observable and recoverable | PARTIAL | greenhouse transplant recovery hints are wrong (`GH-TRANSPLANT-HINT`) |
| Settled and durable | PASS | post-invoke invariants; absolute ordinals for fault/service/idempotency |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

| Failure | Rejection code | Recovery path | Source |
|---|---|---|---|
| Duplicate enable | `ALREADY_CONTAINED` | no action needed; `disable` then `enable` if a reset is wanted | `greenhouse-climate.ts#enableGreenhouseClimate` |
| Out-of-range setpoint | `VALIDATION_ERROR` | correct `setpointC`/`targetHumidityPct`; unknown mode too | `greenhouse-climate.ts#setGreenhouseClimate` |
| Controller fault | `CONTROLLER_FAULT` from `setGreenhouseClimate`; high alert | `manage_greenhouse action=service` (2,500c) or wait for self-clear + 1,500c residual | `greenhouse-climate.ts#serviceGreenhouseClimate`, `#greenhouseAlerts` |
| Disease outbreak | humidity/pest alerts; sticky ≥20 → beneficial alert | vent/lower humidity + `action=beneficials` | `greenhouse-climate.ts#greenhouseAlerts` |
| Invalid beneficial release | `INCOMPATIBLE_BENEFICIAL`, `NO_ACTIVE_CROP`, `ENABLING_TOOL_REQUIRED`, `PRECONDITION_FAILED/DUPLICATE_RELEASE`, `RECORD_CAP_EXCEEDED` | choose a targeting species, enable seam, wait a day or free a cap slot | `greenhouse.ts#greenhouseToolEntries`, `beneficials.ts#beneficialTargetsCrop` |
| Flood-damaged structure | active-flood/overdue notices | `protect_flood_assets` (sandbags) → `repair_structure` | `infrastructure.ts`, `infrastructure-assets.ts#protectAssetsFromFlood` |
| Double sale | `UNKNOWN_STRUCTURE` after removal; `PRECONDITION_FAILED`/`SALE_REQUIRES_LIEN_RELEASE` before | re-list/clear lien/in-use first | `structures.ts#structuresToolEntries` |

- **Invariants.** `assertGreenhouseState` (`invariants-extra.ts#1132`) rejects a seam without an owning `protectedStructure`, unknown mode, out-of-bounds setpoint/humidity/degree-hours/sticky count/beneficial count/records/fault; the hub `assertStateInvariants` (line 205) calls it and runs post-invoke from `dispatcher.ts#1620`, plus `tick.ts`, `effects.ts`, scheduler, persistence and facade. A climate seam cannot be sold as a structure because `sell_structure` operates on `state.structures` and `clearProtectedStructureSeams` removes the seam when the owning structure is sold.
- **Energy shortfall.** `GREENHOUSE_ENERGY_UNPAID` notice with `enablingTool: manage_greenhouse action=status`; no free degree-hours credited when unpaid.
- **Non-destructive rejection.** Every handler failure returns the original `state` object; no partial mutation escapes.

## Entity-specific checks

- Specific, non-destructive codes and recovery paths for all seven listed failures. **PASS (source),** except the transplant hints noted above.
- `assertStateInvariants` prevents seam-as-structure sale, double sale and inconsistent crop/energy state across a tick. **PASS (source).**

## Findings

- **GH-TRANSPLANT-HINT (Low)** — see [stage 9](09-enterprise-interaction.md) and `findings-and-fixes.md`: `TRANSPLANT_REQUIRES_NURSERY` and `TRANSPLANT_NOT_READY` name enabling tools that cannot satisfy their prerequisites.

Back to the [pack index](README.md).
