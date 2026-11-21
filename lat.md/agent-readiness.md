# Agent readiness audits

Persona-scoped readiness audits live under [[agent-readiness]] and measure which public tools reach real state mutations across a 365-day season.

Each audit compares the design docs against shipped handlers, tool registration, and a fixed-seed dispatcher run, then records what works, what blocks an agent, and the exact fixes.

[[agent-readiness/certified-organic-ecosystem-farmer]] audits the compliance, certification, records, ecosystem-credit, and government-program tech tree. [[agent-readiness/adaptive-strategy-switching-farmer]] audits whether mid-season pivots into new enterprises and capacity are reachable, additive, and non-destructive. [[agent-readiness/small-ruminant-sheep-lamb-farmer]] audits the species-specific wool/lamb branch end to end.

## Certified and ecosystem-services farmer

The certification/credit loop is reachable and settles real cash, but its headline organic premium and FSA income are constrained by horizon and spot-check rules.

Verified with `--seed 1` through `createRun` → `createSession` → `invokeTool`: `apply_certification`, `file_log_entry`, ecosystem enrollment/verification/settlement, and EQIP grants mutate state and post ledger entries; [[src/farmbench/engine/certifications.ts#resolveCertificationSale]] applies the active premium on the live sale path, and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents]] pays verified credits. No duplicate/shadowing tool registrations exist in [[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]].

Two verified limits shape the strategy: `organic` declares a three-year transition in the certification catalog, so [[src/farmbench/engine/certifications.ts#createCertificationApplication]] cannot reach `certified` status within one 365-day run; and [[src/farmbench/engine/programs.ts#postFsaArcPlc]] spot-checks standing crop on the payment day, so a harvested crop yields an `FSA_SPOT_CHECK_FAILED` notice instead of payment. [[src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback]] and [[src/farmbench/engine/programs.ts#fsaEligibility]] are published helpers with no live callers, and [[src/farmbench/engine/commands.ts#executeCommand]] is intentionally unwired, so dispatcher-driven work orders do not emit automatic operations-log entries. See the audit's `findings-and-fixes.md` for the full ranked list.

## Adaptive strategy-switching farmer

This audit checks whether a crop-base farm can pivot mid-season into bees, poultry, a herd, land, crew, and machinery while keeping earlier domains alive through a 365-day dispatcher run.

Verified with `--seed 1` through `createRun` → `createSession` → `invokeTool`: `manage_bees action=establish`, `buy_livestock`, `hire_worker`, `buy_machine`, and `buy_land` all register real state mutations; [[src/farmbench/engine/active-domains.ts#activeDomains]] gains new domains, and [[src/farmbench/engine/systems.ts#createStandardSystems]] plus [[src/farmbench/runner/dispatcher.ts#createSession]] keep the tick-system set static, so adding an enterprise never diverges [[src/farmbench/engine/tick.ts#runTick]]. `buy_land` creates a field that `plant_field` can target.

The audit records why the loop is not yet profitable or fully observable: [[src/farmbench/engine/observe.ts#buildObservation]] now publishes up to four opportunities with labels and prerequisites, though events still appear only at onset; [[src/farmbench/engine/farm-plan.ts#recordFarmPlan]] forbids re-filing a plan for the year, so variance cannot re-baseline after a pivot; [[src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision]] is never called by the night scheduler and its resume gates have no tool; and [[src/farmbench/engine/scoring.ts#scoreFarmRun]] collects no NAV bucket for automation or sensor capital, so those purchases are scored as pure loss. See the audit's `findings-and-fixes.md` for the ranked list.

## Small-ruminant sheep / lamb farmer

This audit checks whether buying sheep, registering species detail, stewardship chores, shearing, FEC drench, guardian controls and product sales form a reachable 365-day branch through the public dispatcher.

Verified with `--seed 1` through `createRun` → `createSession` → `invokeTool`: `buy_livestock`, `register_species_detail`, `perform_species_chore`, `manage_herd_work` weigh/drench, `manage_predation` install, `shear_wool` and `husbandry_task shear` all mutate real state, and `sell_product wool` settles cash through [[src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct]]. Fixed since the audit: same-day notice ids are deduplicated by [[src/farmbench/core/ids.ts#uniqueNoticeId]], the two shearing paths share `woolLastShearYearIndex` so one clip cannot be double-credited, and weigh sessions default to the species baseline instead of inventing a 500 kg sheep. Also fixed: fallback schemas now expose `species`/`head`, and `process_livestock` mints the cull/meat lots the advertised product aliases need. See the audit's `findings-and-fixes.md` for the full severity-ranked list.

## Strictly crops-only farmer

This audit checks whether planting, tending, harvest, storage, hauling and sale form a reachable, profitable 365-day loop through the public dispatcher without any animal enterprise.

Verified with `--seed 1` through `createRun` → `createSession` → `invokeTool` and with `runLifecycleDriver`: [[src/farmbench/tools/registry/observability.ts#observabilityToolEntries]] reads trafficability and [[src/farmbench/engine/observe.ts#buildObservation]] publishes `pendingInputs`; [[src/farmbench/tools/registry/inputs.ts#inputsToolEntries]] schedules deliveries; [[src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion]] settles plant and harvest into `cropStand` and graded inventory lots; [[src/farmbench/tools/registry/markets.ts]] returns a `redirect: ['sell_spot','settle_elevator']` for crop products. The clock advances exactly 1460 ticks per year.

Fixed since the audit: [[src/farmbench/tools/registry/inputs.ts]] deduplicates ETA notice ids via [[src/farmbench/core/ids.ts#uniqueNoticeId]], and crop-work tools bind a machine/operator or queue instead of charging seed for a `proposed` order that never runs. Still a blocker: [[src/farmbench/engine/water-rights.ts]] writes `lastIrrigationYearIndex` without `lastIrrigationDay`, so any irrigate work order fails the water date check in [[src/farmbench/engine/state/invariants-sensing-marketing-water.ts]] on the next tick, and [[src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder]] consumes seed for a `proposed` order that [[src/farmbench/engine/scheduler/index.ts#runScheduler]] never runs. The full ranked list, including cash-vs-book settlement, missing grades, and fixed-seed profitability, lives in `agent-readiness/crops-only-farmer/findings-and-fixes.md`.
