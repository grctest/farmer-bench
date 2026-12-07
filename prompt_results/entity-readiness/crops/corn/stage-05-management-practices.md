# Stage 5 - Management practices: best and worst

## Stage question

Do the practices that raise or ruin a corn crop actually change persisted state - seedbed and downforce, population and calibration, scouting before spray, label/PHI/REI, header match, combine settings, residue/tillage, refuge/cleanout and pollinator protection - and are blocked actions recoverable instead of paid and forgotten?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `plant_field`, `spray_field`, `scout_field`, `terminate_crop`, `set_tillage_system`, `configure_machine`, `harvest_field` are registered once each. |
| Reachable | Pass | source-verified | Opening fleet has planter, sprayer, combine and corn header; chemicals/seed come from the input market. |
| Executed | Pass | source-verified | Each tool routes to a real handler that writes a work order or effect; completion handlers settle the practice. |
| Effective | Pass | source-verified | Seedbed, downforce, calibration error, spray efficacy, bee hazard, header mismatch and mulch bonus all reach stand quality/quantity. |
| Observable & recoverable | Pass | source-verified | Refusals carry specific codes and an enabling tool (`PLANT_BACK_RESIDUE`, `FIELD_NOT_TRAFFICABLE`, `WORK_WINDOW_CLOSED`, `LABEL_VIOLATION`, `IMPLEMENT_INCOMPATIBLE`); queued orders stay visible with `workOrderStatus`. |
| Settled & durable | Pass | source-verified | Calibration stamps, spray stamps, mulch/till order and work-order effect data persist. |
| Repeatable & economical | Pass (technical) | source-verified | A second pass re-reads persisted stamps (single-writer guards), so replay is idempotent. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Seedbed factor (prepared same-year bonus +0.08) | `crop-interventions.ts:52` (`plantingSeedbedFactor`), `:126` (`SEEDEBED_ESTABLISHMENT_BONUS_PCT`); consumed `crop-completion.ts:1011-1028` | source-verified | Wired |
| Downforce establishment factor | `crop-interventions.ts:133` (`downForceEstablishmentFactor`); called `:101` | source-verified | Wired |
| Population target sanity and seed-rate conversion | `registry-work-order-planting.ts` population check; `catalog/seed-populations.ts:229` (`seedPopulationForCrop`) | source-verified | Wired |
| Planter calibration error and uneven emergence | `calibration.ts:335` (`planterSeedErrorPct`), `:205` (`unevenEmergencePenaltyPct`); consumed `crop-completion.ts:909-940` | source-verified | Wired |
| Plate/meter setup factor | `crop-completion.ts:466` (`plateMeterEstablishmentFactor`); used `:958-965` | source-verified | Wired |
| Spray coverage efficacy (setup/scouting/overlap/drift) | `crop-interventions.ts:235` (`sprayCoverageEfficacy`); consumed `crop-operations.ts:1020` | source-verified | Wired |
| PHI/REI/plant-back/buffer/pollinator label gates | `application-constraints.ts:447-461` (`pollinatorAllowed`), `:600-640` (label refusal), `:1550` | source-verified | Wired into `spray_field` booking |
| REI entry outcome (blocked by default, override requires a logged id) | `crop-interventions.ts:455` (`reiEntryOutcome`) | source-verified | Wired |
| Scouting before spray: fresh low-threshold scouting refuses the booking | `sprayThresholdBlock` in `field-work.ts` (invoke `:400-403`); `scout_field` `:681` | source-verified | Wired |
| No-till refuses a `till` order | `registry-work-orders.ts:531-540` via `tillageSystemForbids`/`tillageConflictReason` (`tillage-policy.ts:84-116`); defence-in-depth invariant `invariants-extra.ts:1874` | source-verified | Wired |
| Mulch-before-till +2.5% leg for corn | `timing-curves.ts:1141-1152` (`MULCH_BONUS_CROPS`), `yield.ts:499-515` (`establishmentBonusPct`); consumed `crop-completion.ts:968-1000,1047` | source-verified | Wired |
| Header match enforced and mismatch priced (18% loss + 5% dock) | `machinery.ts:967` (`headerCoversCrop`), `harvest.ts:454` (`headerMismatchOutcome`), `machine-capability.ts:919`; tool `harvest_field` `field-work.ts:633` | source-verified | Wired |
| Combine calibration/settings priced | `machinery.ts:832` (`checkMachineConfigure`), `:1615` (`COMBINE_SETTING_WINDOWS`), `:1636` (`combineRotorLossPct`), `:1665` (`crackedGrainDockPct`); settled `crop-completion-harvest.ts:832-856` | source-verified | Wired |
| Bee-hazard yield loss when spraying bloom beside foraging colonies | `crop-quality.ts:2036-2043` (`beeHazardYieldFactor`); consumed `crop-completion-harvest.ts:1096` | source-verified | Wired at harvest, with a spray-time pollinator gate |
| Rock ingestion damage and downtime | `harvest.ts:517` (`rockIngestionOutcome`); consumed `crop-completion-harvest.ts:857-870` | source-verified | Wired |

## Full trace

- Public tool: `plant_field` (`field-work.ts:273`), `spray_field` (`:352`), `scout_field` (`:681`), `harvest_field` (`:628`), `terminate_crop` (`:558`), `set_tillage_system` (`:1667`).
- Schema/registration/availability: closed schemas (`schemaWithExtraArgs`), one registration per name, `exportToolSchemas` (`registry.ts:844`), `availableToolsForState` (`registry.ts:747`).
- Handler: `createPlantingWorkOrder` (`registry-work-order-planting.ts:577`), `createSprayWorkOrder`, `createHarvestWorkOrder` (`registry-work-order-harvest.ts:235`), `createOperationWorkOrder` (`registry-work-orders.ts`).
- Engine mutation: completion `applyCropWorkOrderCompletion` (`crop-completion.ts:1663`) -> `applyPlantCompletion` (`:760`), `applyFieldOperationCompletion` (`crop-operations.ts:1533`), `applyHarvestCompletion` (`crop-completion-harvest.ts:357`).
- Scheduler/Night: the scheduler dispatches and posts fuel/wear (`scheduler/index.ts#runScheduler`); paused orders carry over with bounded auto-cancel (`scheduler/carry-over.ts`).
- Observation: activation view `withActivationView` (`work-order-planning.ts:136`), field status, `get_action_capacity`.
- Ledger/NAV: seed/chemical expense at consumption; labour/fuel by the scheduler; crop value in NAV.
- Invariants: `assertStateInvariants` (`state/invariants.ts:117`), including tillage, fertilizer reservation and inventory checks.

## Source-verified specifics

- The no-till refusal is a clean tool refusal with `tillageSystem` and `reason` in the payload, not a crash; the invariant pass is a second line of defence.
- A rejected planting returns the pristine input state - violations are recorded only on the success path (`registry-work-order-planting.ts:841-855`), so a refusal cannot leak diagnostic records or consume seed.
- Combine settings and header mismatch are priced twice-protected: once at order creation/capability verdict and once at completion, with a single-writer stamp (`hasCombineLossApplied`, `harvest.ts:41-44`) preventing the machinery Night pass from charging the same lot again (`machinery-system.ts:1521`).

## Gaps

- No runtime probe: the best/worst practice loop is source-verified, not executed.
- Magnitudes (calibration penalties, bee-hazard 0.88) are provisional extension-service estimates.
