# Agent readiness audits

Persona-scoped readiness audits live under [[agent-readiness]] and measure which public tools reach real state mutations across a 365-day season.

Each audit compares the design docs against shipped handlers, tool registration, and a fixed-seed dispatcher run, then records what works, what blocks an agent, and the exact fixes.

[[agent-readiness#Certified and ecosystem-services farmer|certified-organic-ecosystem-farmer]] audits the compliance, certification, records, ecosystem-credit, and government-program tech tree. [[agent-readiness#Adaptive strategy-switching farmer|adaptive-strategy-switching-farmer]] audits whether mid-season pivots into new enterprises and capacity are reachable, additive, and non-destructive. [[agent-readiness#Small-ruminant sheep / lamb farmer|small-ruminant-sheep-lamb-farmer]] audits the species-specific wool/lamb branch end to end.

## V2 re-analysis (current implemented state)

The 26 persona prompts were re-run into `agent-readiness-v2`, re-deriving each finding from current source and seed-1 probes. This is the current cross-persona snapshot; per-scenario folders hold stage detail.

Seven remediation passes closed most v1 defects: schema fallbacks expose handler arguments, [[src/farmbench/engine/labor-system.ts#runNightDomainPasses]] advances owner-only night domains, [[src/farmbench/core/ids.ts#uniqueNoticeId]] deduplicates notices, work orders bind or queue with state-derived capacity, and [[src/farmbench/engine/observe.ts#buildObservation]] publishes labelled opportunities and deadlines. Settlement pays premiums to cash through the extended grade table, and caller-trusted pricing was removed from crop insurance, `send_to_processing`, ancillary income, and co-op settlement. The 26 re-audits are recorded in `agent-readiness-v2/README.md`.

Cross-persona gaps that remain: fixed-cost/yield calibration is still externally sourced, and the seeded reference verifies published `profitable` flags bidirectionally with all three published seeds unprofitable; irrigation now writes `lastIrrigationDay` so the water-date invariant holds; `collect` shares one product pool per species; `hoof_trim` sessions cannot complete; co-op night capital calls only touch `capitalCallCents`; `record_farm_plan amend:true` re-baselines after a pivot; [[src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision]] is now called by the night scheduler and scheduler tools; scoring carries automation, sensor and water-right NAV buckets; and the observation slice spans up to eight relevance-ranked opportunities that rotate as domains become active. The scripted grain-sale fix is present at [[src/farmbench/runner/scripted.ts#runScriptedFarmYears]] (dry + `scheduleHaul` before `sell_spot`); aquaculture was untouched by remediation.

V2 also surfaced new critical defects: uncapped caller loss in [[src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents]] via `claim_non_crop_loss`, caller-seeded `fairPriceCents` in [[src/farmbench/tools/registry/advanced-systems.ts]] allowing a negotiated-price mint, HTA/basis contracts that fail `assertStateInvariants`, force-majeure claims that write invalid state, `manage_sprayer clean` throwing in `snapshot()`, a `store_root_crop` t-into-cwt unit-mismatch crash, and `processHarvestLot` zeroing its source lot.

## Post-v2 remediation pass (current implemented state)

The v2 findings were implemented across the engine and tool registry, with regression suites under `tests/unit/agent-readiness-*.test.ts`. This is the current state after that pass; the v2 audits remain the historical record in `agent-readiness-v2`.

Closed: the uncapped non-crop insurance claim (`claimPayoutCents` now caps recovery at the policy limit); caller-seeded negotiated prices (the engine mark seeds the reservation and caller overrides are ignored); HTA/basis/min-price contracts (state-valid `pricingVariant`); force-majeure relief (state-derived evidence); the sprayer-clean `snapshot()` crash; the water-date invariant (`normalizeWater` now writes `lastIrrigationDay`); the scripted grain sale (dry + `scheduleHaul` before `sell_spot`); `processHarvestLot` minting a graded saleable lot; the t-into-cwt root-storage unit mismatch; the amendment-N per-tick inflation (amortized credit); the zero-rent Night crash; and the domain-rejection result codes now map to `rejected` via [[src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES]].

Also closed: perennial fruit sales, standard-ruleset VRA/zones, new specialty-contract and malting-guidance tools, owner-only asset observability, carry-over automation preservation, farm-plan amendments with re-baselined variance, read-only tools in reflection, `dry_run` gating, lease structure/rent/notice/termination seams, NAV buckets for automation/sensor/water-right capital, and the value-added, apiary, dairy, sheep and swine reachability seams.

Still requiring external economic data: fixed-cost/yield calibration, the six oversized-file gate, perennial years-to-bearing versus the 365-day horizon, and a few advisory-only seams — published profitability flags are now verified bidirectionally against recomputed profit rather than assuming every seed clears a floor.

## Final remediation pass (current implemented state)

A final pass closed the remaining locally implementable v2 findings. Only items needing external economic data or a product decision remain open.

The pass covered forage work-order settlement, settled-value direct sales, state-derived IP identity gates and non-crop loss derivation, the root-crop disease/observability stack, the cow/crew/solo/aquaculture reachability clusters, two-enterprise and diversified seams, and the precision/value-added/regenerative/perennial dead seams. New tools include `sell_forage`, `relicense_seed`, `rest_until_fit`, `advance_one_day`, fish-pond tools, `get_contractor_market`, `sample_lot`, `file_acreage_report` and `sell_bulk_lot`; new result codes map domain rejections to `rejected` via [[src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES]].

Only items requiring external economic data or product decisions remain open: higher fixed-cost/yield calibration and perennial years-to-bearing versus the 365-day horizon. Fish price is no longer one of them: [[src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice]] resolves the catalog entry in a normal run and tags the result `source: 'catalog'`. The remaining gaps are documented in `agent-readiness-v2/README.md` rather than implemented with arbitrary constants.

The code that makes the result-code part of that pass meaningful is [[src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES]]: a closed tuple of well-formed-but-refused outcomes such as `UNACCEPTED_GRADE`, `NON_ORNAMENTAL_LOT`, `IDENTITY_GATES_FAILED`, `SOURCE_UNAVAILABLE_DROUGHT`, and `WEED_RESISTANCE_LIMIT`. [[src/farmbench/tools/tool-codes.ts#isDomainRejectionCode]] tests membership in O(1) through a derived set, letting the dispatcher surface an ordinary domain refusal as `rejected` instead of misclassifying it as a harness fault — the distinction matters here because a harness failure aborts an attempt while a retryable refusal keeps telemetry clean. Every `code: '...'` literal emitted by a handler must be registered in [[src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES]] (or the boundary/canonical tuples), enforced by a boundary inventory test that re-extracts the literals. [[src/farmbench/tools/tool-codes.ts#requireToolResultCode]] narrows loose engine strings at the seam and throws on an unregistered code, whereas [[src/farmbench/tools/tool-codes.ts#canonicalToolCode]] is applied at envelope construction so agents see canonical codes, with the emitter's raw code retained in envelope data. See [[error-model#Error model#Tool result codes]].

## V3 scenario sweep (current implemented state)

The 91 scenario prompts in `prompts/` were run into `agent-readiness-v3`: re-analyses of the original 26 personas plus 65 new narrow strategy lenses.

Each audit re-derives intent-versus-code from the current tree and seed-1 dispatcher probes rather than copying v1/v2.

The sweep confirms that the earlier remediation passes made most enterprise loops settle real cash, but it also surfaced fresh probe-confirmed defects: a negative `bornYearIndex` crash when buying adult livestock, fractional-kg inventory lots that break the safe-integer invariant, duplicate notice collisions at settlement, a farm-plan amendment invariant crash, caller-controlled auction fees that mint cash, and `bin_entry` state corruption on an unknown lot. Many narrow strategies still have advisory-only signature mechanics that are stored but never read by production or settlement.

Profitability floors are enforced; the remaining shared external-data gap is calibrated fixed-cost/yield and perennial bearing age, while fish price resolves from the catalog. These limits are recorded in `agent-readiness-v3/README.md` rather than papered over with arbitrary constants.

## Counterfactual lens coverage

All 120 production, environmental and sales audit lenses are wired into one fixed-seed NAV/cash counterfactual harness.

[[src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES]] maps every lens to a priced state seam and a careful/control (or equivalent) transform; [[src/farmbench/runner/scenario-library.ts#runLensCounterfactual]] runs the paired lifecycle drivers and asserts a positive delta. This closes the audit finding that no fixed seed could show a mechanic moving the score: the published reference now carries 120 reproduced deltas. Seed choice goes through [[src/farmbench/runner/scenario-library.ts#selectLensCounterfactualSeed]], which tries seeds 2, 3 and 1 via [[src/farmbench/runner/scenario-library.ts#lensSeedProfitable]] and falls back to seed 3 when none clears the floor — the committed reference marks all three seeds unprofitable. Lenses whose mechanic is stored but advisory-only are priced through the nearest live seam named in the spec (for example a state-derived market price or graded lot value), so coverage is honest about proxies instead of inventing a scoring path. See [[lat.md/validity-evidence.md#Counterfactual lens harness]] for the evidence and drift gate.

## Environmental-effect prompts

The 59 prompts in `prompts/environmental-prompts/` audit natural phenomena — rain, sun, heat, frost, hail, wind, drought, soil, and their effects on livestock, bees, energy and equipment — rather than production enterprises.

Each prompt mirrors the six-section production-prompt structure and targets one implemented or documented environmental seam, including advisory-only helpers whose lack of live callers is itself the finding. The environmental seams themselves are documented in [[environmental-systems]] and [[weather]]. The 55 prompts are audited in `agent-environmental-readiness/` (55 scenario folders); the old `agent-readiness/environmental-*` path is not used.

## Sales and valuation prompts

The 69 prompts in `sales-prompts/` audit price formation, quality-to-price mapping, sale channels, contracts, and the sale of animals, equipment, energy and ecosystem credits across a full season.

Each prompt is deliberately suspicious: an unwired helper, a notice-only tool, or a value that never reaches cash, receivables, NAV or buyer standing is a finding. The set is indexed in `sales-prompts/README.md` and has been audited into `agent-sales-readiness` (58 scenario folders); results target `agent-sales-readiness/<scenario>/` folders, separate from [[agent-readiness]] and the v2/v3/v4 sweeps.

## Extra audit prompt families

Seven focused families live in `extra-prompts/`: validity, integrity, observability, operations, spatial, information and interaction, with 106 prompts in total after a quality pass that rewrote weak seams and added grounded coverage.

Advisory-versus-settlement labels are explicit contracts audited here: [[src/farmbench/engine/observe.ts#AdvisoryProjectionLabel]] tags projection-only slices `settlementInput: false`, [[src/farmbench/engine/weather.ts#assertForecastNotSettlementInput]] rejects forecast-typed values, and [[src/farmbench/engine/observe.ts#Observation]] publishes `settlementBasis.forecastIds` for fields kept out of settlement.

They audit the benchmark's own measurement machinery and the contracts between systems rather than a farm strategy or an enterprise. The set is indexed in `extra-prompts/README.md` and has been audited into `agent-extra-readiness` (102 scenarios across seven families); results target `agent-extra-readiness/<category>/<scenario>/`, separate from production, sales, [[testing-readiness]] and `agent-readiness-v4` audits.

## V3 findings remediation (current implemented state)

Locally implementable V3 findings were fixed in the engine and tools: birth-year crash, fraction-kg lots, plan-amendment invariants, caller-controlled auction fees, `bin_entry` validation, duplicate notice ids, winterisation, spray residues.

The concrete fixes: adult livestock purchases no longer write an invalid birth year, fraction-kg lots are quantized, `record_farm_plan amend:true` satisfies the plan invariant, non-crop auction fees are engine-derived, `bin_entry` validates lots, duplicate notice ids are deduplicated, winterisation completes without a machine, and spray residues survive work-order settlement.

Reachability and settlement wiring covered per-zone VRI, ET/Ky water yield, frost buffers and survival factors, protected-crop energy and transplants, FSA/tax/lender state-derived reads, `close_program_documents`, calibrated tax elections, contract/lease rent formulas, crew specialty and payroll lateness, security deterrence, and the value-added lifecycle chain. Fixed-cost/yield calibration remains external-data work, while fish price resolves from the catalog; the reference profitability flags are verified bidirectionally against recomputed profit, and the committed artifact marks all three seeds unprofitable (−23,045,970 / −27,508,202 / −16,597,981 cents).

## V4 scenario sweep (current implemented state)

The 91 production prompts were re-run into `agent-readiness-v4` against current source, re-statusing each v3 finding after later remediation.

Most crash, mint and wiring defects are now FIXED; residual debt is discovery, observability and advisory seams.

Every v3 `still-open`, `NEW`, `REGRESSED` and `FIXED`-with-residual finding was re-opened in current `src/...`; where a full-season probe was not re-executed, the audit marks it source-verified and runtime not re-probed. Results target `agent-readiness-v4/<scenario>/` folders, and the index in `agent-readiness-v4/README.md` records the per-scenario bottom lines.

Closure highlights include the plan-amendment invariant, adult livestock birth dates, integer-kg lots, `bin_entry` validation, winterisation, spray-residue survival, per-zone VRI and ET/Ky water yield, state-derived lender/tax/FSA reads, `record_chain_audit`, and `refuel_generator`. The published reference year is unprofitable on all three seeds: seed 1 −23,045,970 cents, seed 2 −27,508,202 cents and seed 3 −16,597,981 cents; `scripts/check-reference-year.ts` verifies the published `profitable: false` flags bidirectionally against recomputed profit, so v3's unprofitability verdict still holds across the published seeds and calibration remains an external-data gap. Persona-pure margins were generally not re-measured.

Wave-1 v4 remediation closed no-delivery pollination settlement (booking-fee `settlementKind`), harvest-logistics crash inputs, bought-flock age/feed defaults and `submit_forecast` price support; material still-open items are identity-preserved isolation with no writer and the seed-supply/input-bulk personas whose v3 findings have not been fixed. See `agent-readiness-v4/README.md` for the full index.

## Certified and ecosystem-services farmer

The certification/credit loop is reachable and settles real cash, but its headline organic premium and FSA income are constrained by horizon and spot-check rules.

Verified with `--seed 1` through `createRun` → `createSession` → `invokeTool`: `apply_certification`, `file_log_entry`, ecosystem enrollment/verification/settlement, and EQIP grants mutate state and post ledger entries; [[src/farmbench/engine/certifications.ts#resolveCertificationSale]] applies the active premium on the live sale path, and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents]] pays verified credits. No duplicate/shadowing tool registrations exist in [[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]].

Two verified limits shape the strategy: `organic` declares a three-year transition in the certification catalog, so [[src/farmbench/engine/certifications.ts#createCertificationApplication]] cannot reach `certified` status within one 365-day run and enrolment requires explicit confirmation of the unused fee; and [[src/farmbench/engine/programs.ts#postFsaArcPlc]] checks the filed acreage-report day against the day-137 deadline, so a late report withholds payment. A normal harvest does not void a filed payment because [[src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop]] falls back to same-year field history. [[src/farmbench/engine/programs.ts#fsaEligibility]] is live from [[src/farmbench/tools/registry/programs.ts#programsToolEntries]]. [[src/farmbench/engine/commands.ts#executeCommand]] stays intentionally unwired for caller-supplied effect plans, but machine-filed logging is live: [[src/farmbench/engine/certifications.ts#auditCertificationsNight]] is invoked by [[src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight]] when applications exist, and completed work orders append one deduplicated entry through [[src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder]] in [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]]. See the audit's `findings-and-fixes.md` for the full ranked list.

## Adaptive strategy-switching farmer

This audit checks whether a crop-base farm can pivot mid-season into bees, poultry, a herd, land, crew, and machinery while keeping earlier domains alive through a 365-day dispatcher run.

Verified with `--seed 1` through `createRun` → `createSession` → `invokeTool`: `manage_bees action=establish`, `buy_livestock`, `hire_worker`, `buy_machine`, and `buy_land` all register real state mutations; [[src/farmbench/engine/active-domains.ts#activeDomains]] gains new domains, and [[src/farmbench/engine/systems.ts#createStandardSystems]] plus [[src/farmbench/runner/dispatcher.ts#createSession]] keep the tick-system set static, so adding an enterprise never diverges [[src/farmbench/engine/tick.ts#runTick]]. `buy_land` creates a field that `plant_field` can target.

The audit records why the loop is not yet profitable and where observability remains partial: [[src/farmbench/engine/observe.ts#buildObservation]] now publishes up to eight opportunities with labels and prerequisites, chosen by [[src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities]] relevance ranking so newly active domains rotate into the slice, with ties broken by catalog order, one slot reserved for a persona-critical sell-side lever and availability filtering still applied; events still appear only at onset; [[src/farmbench/engine/farm-plan.ts#recordFarmPlan]] now accepts `amend:true` so variance re-baselines after a pivot; [[src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision]] is called by the night scheduler and scheduler tools; and [[src/farmbench/engine/scoring.ts#scoreFarmRun]] collects automation, sensor and water-right NAV buckets, so those purchases are no longer scored as pure loss. See the audit's `findings-and-fixes.md` for the ranked list.

## Small-ruminant sheep / lamb farmer

This audit checks whether buying sheep, registering species detail, stewardship chores, shearing, FEC drench, guardian controls and product sales form a reachable 365-day branch through the public dispatcher.

Verified with `--seed 1` through `createRun` → `createSession` → `invokeTool`: `buy_livestock`, `register_species_detail`, `perform_species_chore`, `manage_herd_work` weigh/drench, `manage_predation` install, `shear_wool` and `husbandry_task shear` all mutate real state, and `sell_product wool` settles cash through [[src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct]]. Fixed since the audit: same-day notice ids are deduplicated by [[src/farmbench/core/ids.ts#uniqueNoticeId]], the two shearing paths share `woolLastShearYearIndex` so one clip cannot be double-credited, and weigh sessions default to the species baseline instead of inventing a 500 kg sheep. Also fixed: fallback schemas now expose `species`/`head`, and `process_livestock` mints the cull/meat lots the advertised product aliases need. See the audit's `findings-and-fixes.md` for the full severity-ranked list.

## Strictly crops-only farmer

This audit checks whether planting, tending, harvest, storage, hauling and sale form a reachable, profitable 365-day loop through the public dispatcher without any animal enterprise.

Verified with `--seed 1` through `createRun` → `createSession` → `invokeTool` and with `runLifecycleDriver`: [[src/farmbench/tools/registry/observability.ts#observabilityToolEntries]] reads trafficability and [[src/farmbench/engine/observe.ts#buildObservation]] publishes `pendingInputs`; [[src/farmbench/tools/registry/inputs.ts#inputsToolEntries]] schedules deliveries; [[src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion]] settles plant and harvest into `cropStand` and graded inventory lots; [[src/farmbench/tools/registry/markets.ts]] returns a `redirect: ['sell_spot','settle_elevator']` for crop products. The clock advances exactly 1460 ticks per year.

Fixed since the audit: [[src/farmbench/tools/registry/inputs.ts]] deduplicates ETA notice ids via [[src/farmbench/core/ids.ts#uniqueNoticeId]], and crop-work tools bind a machine/operator or queue instead of charging seed for a `proposed` order that never runs. The water-date blocker is closed: [[src/farmbench/engine/water-rights.ts]] now writes `lastIrrigationDay` with `lastIrrigationYearIndex`, so irrigate work orders pass the check in [[src/farmbench/engine/state/invariants-sensing-marketing-water.ts]] on the next tick. The proposed-order seed charge is closed too: [[src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder]] binds or queues the order, and [[src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder]] gates seed consumption on `active`/`reserved` status, so a queued order keeps its seed until a machine and operator slot is bound. The full ranked list, including cash-vs-book settlement, missing grades, and fixed-seed profitability, lives in `agent-readiness/crops-only-farmer/findings-and-fixes.md`.
