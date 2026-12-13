# Stage 4 - Planting and tending

Do scouting and beneficials change live pest/yield factors, and do spray work orders
respect label/REI and weather gates?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - planting | `plant_field` registered in the field-work registry; greenhouse crops are ordinary catalog crops gated by season/weather | source-verified | pass |
| Exposed - scout | `manage_greenhouse action=scout` (`greenhouse.ts#greenhouseToolEntries`) | source-verified | pass |
| Exposed - beneficials | `manage_greenhouse action=beneficials` and `release_beneficials` both use `releaseBeneficials` (`src/farmbench/engine/beneficials.ts:133`) | source-verified | pass |
| Exposed - spray | normal `spray_field` work order; `pause_spray`/`resume_spray` env aliases map to `pause_work_order`/`resume_work_order` (`input-schema-fallbacks.ts#ENV_TOOL_NAME_ALIASES`) | source-verified | pass |
| Reachable - scout | climate seam required (`NOT_FOUND`), 3-day cooldown (`PREREQUISITE`) | source-verified | pass |
| Reachable - beneficials | active crop (`NO_ACTIVE_CROP`), valid id (`VALIDATION_ERROR`), crop-target match (`INCOMPATIBLE_BENEFICIAL`), enabled climate (`ENABLING_TOOL_REQUIRED` with required action), once/day (`PRECONDITION_FAILED`), record cap (`RECORD_CAP_EXCEEDED`), cash/input lot (`INSUFFICIENT_FUNDS`/`INSUFFICIENT_INVENTORY`) | source-verified | pass |
| Executed - scout | seeded uniform noise x max sticky x `(0.5 + degree-hour pressure)`; sets sticky count and scout date | source-verified | pass |
| Executed - beneficials | `releaseBeneficials` posts `crop_protection`/`cash`, consumes an optional persisted lot, appends a capped release record; the greenhouse wrapper also records a 28-day climate release | source-verified | pass |
| Effective - biologicals | `greenhouseDiseaseFactor` subtracts up to 0.5 from humidity disease pressure for active releases; `beneficialFieldFactor` scales pest damage in `agronomy.ts#fieldPestQuality` while releases are active | source-verified | pass |
| Effective - sticky noise | count depends on pressure only through the bounded multiplier; noise is seeded per day/field, so no hidden pressure is disclosed (design) | source-verified | pass |
| Effective - spray gates | work orders enforce active domain, weather window, label/REI and capacity through the scheduler; spray at bloom with adjacent hives feeds `beekeeperFallout` in the apiary tick | source-verified | pass |
| Observable | alerts for high sticky count (`manage_greenhouse action=beneficials`), humidity and faults; `get_field_status` shows stand/beneficials | source-verified | pass |
| Settled / durable | releases persist with expiry; costs post once | source-verified | pass |
| Scout always paid | `chargeGreenhouseEnergy` silently skips the $10 scout fee when cash is short, yet returns `OK` and updates the count/cooldown | source-verified | **gap - GRH-06** |

## Trace

- Public tools: `plant_field`, `manage_greenhouse action=scout|beneficials`,
  `release_beneficials`, `spray_field`, `pause_work_order`, `resume_work_order`.
- Registration: `greenhouse.ts#greenhouseToolEntries`; `TOOL_REGISTRY`.
- Handler: `scoutGreenhouse`, `releaseGreenhouseBeneficials`
  (`greenhouse-climate.ts`); `releaseBeneficials` (`beneficials.ts`).
- Engine mutation: `greenhouseClimate.stickyCount/lastScout*`,
  `beneficialReleases`/`beneficialReleaseRecords`, `field.beneficials`, inventory lot,
  ledger.
- Scheduler/Night: spray work orders through `createSchedulerSystem`; beneficial
  persistence advanced at Night.
- Invariants: `assertGreenhouseState` bounds sticky count and release records.
- Ledger/NAV: beneficial and scout costs post to `crop_protection`/`utilities`.

## Notes

- The scout's sticky count is a noisy observation of degree-hour pressure, not the
  actual pest-pressure field, so the agent cannot read hidden pressure exactly.
- `release_beneficials` and the greenhouse wrapper share one engine gate, so a
  greenhouse release cannot bypass crop compatibility or the input lot.
