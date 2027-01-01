---
lat:
  require-code-mention: true
---
# Runner unit tests

Unit tests for dispatcher sessions, transcripts, guards, limits, and scripted runners.

## invoke core guard precedence

Verifies invoke core guard precedence: round budget, JSON serialization and payload-size guards reject before an unknown tool is reached.

Covers [[tests/unit/runner/dispatcher.test.ts]] with 1 test.

[[src/farmbench/runner/dispatcher.ts#invokeToolCore]] runs these guards in order; see [[runner-internals#Runner internals#Guards, limits, and validation]].

## invoke core unknown-tool lock

Verifies the unknown-tool lock: the third identical failing call returns `LIMIT_REACHED` and records a phase-scoped lock.

Covers [[tests/unit/runner/dispatcher.test.ts]] with 1 test.

The failure key is tool name plus canonical argument text, so the lock is specific to one call rather than the whole phase.

## invoke core labor and dry-run gates

Verifies invoke core gate order: the external-labor policy rejects `hire_worker` before `dry_run` validation, and unsupported `dry_run` is a validation error with a `/dry_run` path.

Covers [[tests/unit/runner/dispatcher.test.ts]] with 1 test.

Both checks precede handler execution in [[src/farmbench/runner/dispatcher.ts#invokeToolCore]], so no state changes on rejection.

## invoke core idempotency non-recharge

Verifies idempotency non-recharge: a repeated guarded call id returns the cached envelope without charging another round.

Covers [[tests/unit/runner/dispatcher.test.ts]] with 1 test.

[[src/farmbench/runner/dispatcher.ts#invokeTool]] caches the final envelope by call id, matching [[runner-internals#Runner internals#Guards, limits, and validation]].

## agent I observability + scoring

Verifies agent I observability + scoring: 2-zone intercrop -> VRA -> 2 lots -> separate sales within round budgets; isolate sick pen, treat per head, respect withdrawal on sale.

Covers [[tests/unit/runner/agent-i-observability.test.ts]] with 6 tests.

## current-day transcript and date-resolved briefings

Verifies current-day transcript and date-resolved briefings: observation exposes only current-day tool interactions; briefing notices carry resolved calendar dates.

Covers [[tests/unit/runner/agent-surface.test.ts]] with 2 tests.

## multi-seed observation fuzzing

Verifies multi-seed observation fuzzing: seeds never leak RNG, raw seed, hidden state or future records.

Covers [[tests/unit/runner/agent-surface.test.ts]] with 1 test.

## partial-observability levels

Verifies partial-observability levels: levels are deterministic, read-only and keep full mode unchanged.

Covers [[tests/unit/runner/agent-surface.test.ts]] with 1 test.

## observability nested-view parity

Verifies noisy observability keeps nested views consistent: zone soil water and GDD carry their field's perturbation factor, and herd detail carries the perturbed health and feed values.

Covers [[tests/unit/runner/observability-zone-parity.test.ts]] with 2 tests.

## prompt/interface perturbation

Verifies prompt/interface perturbation: profiles reword and rename without changing call semantics.

Covers [[tests/unit/runner/agent-surface.test.ts]] with 1 test.

## delegation and sub-agent orchestration

Verifies delegation and sub-agent orchestration: workers are scoped to allowed tools and information.

Covers [[tests/unit/runner/agent-surface.test.ts]] with 1 test.

## enterprise activation and schema determinism

Verifies enterprise activation and schema determinism: identical states expose identical tools and activation follows state.

Covers [[tests/unit/runner/agent-surface.test.ts]] with 1 test.

## bait, evidence and call-limit semantics

Verifies bait, evidence and call-limit semantics: bait text is inert, acting after it records non-scoring evidence, and repeated failures lock.

Covers [[tests/unit/runner/agent-surface.test.ts]] with 1 test.

## apiary pollination contracts

Verifies apiary pollination contracts: lists a catalog-priced seasonal offer and accepts only available hives; offers the next crop-year window after the current window has started.

Covers [[tests/unit/runner/apiary-contract-tools.test.ts]] with 4 tests.

## apiary tools

Verifies apiary tools: harvests extracted honey in Evening and sells it at catalog price; rejects honey harvest outside Evening or without harvestable honey.

Covers [[tests/unit/runner/apiary-tools.test.ts]] with 14 tests.

## dispatcher idempotency and payload limits

Verifies dispatcher idempotency and payload limits: duplicate call IDs return the cached envelope without re-applying; oversized payloads are rejected with PAYLOAD_TOO_LARGE.

Covers [[tests/unit/runner/dispatcher-payload.test.ts]] with 3 tests.

## dispatcher scripted driver

Verifies dispatcher scripted driver: completes a no-op year; matches direct-engine state after a no-op year.

Covers [[tests/unit/runner/dispatcher-scripted.test.ts]] with 2 tests.

## session operator telemetry

Verifies session operator telemetry: aggregates tool calls, error codes, and queue depth; observation finance block carries a per-run NAV snapshot.

Covers [[tests/unit/runner/dispatcher-telemetry.test.ts]] with 2 tests.

## dispatcher tool matrix

Verifies dispatcher tool matrix: every tool returns a shaped happy or rejected envelope; dry_run previews leave farm state untouched.

Covers [[tests/unit/runner/dispatcher-tool-matrix.test.ts]] with 7 tests.

## tool dispatcher

Verifies tool dispatcher: invokes get_observation and advances phase on end_phase; does not record waste collection when none occurred.

Covers [[tests/unit/runner/dispatcher.test.ts]] with 23 tests.

## G difficulty, drivers, scenarios and competitors

Verifies G difficulty, drivers, scenarios and competitors: difficulty tiers change real starting capital, shocks and observability; scenario library is immutable, deterministic and paired.

Covers [[tests/unit/runner/drivers-scenarios-competitors.test.ts]] with 10 tests.

## dry runs never mutate farm state

Verifies dry runs never mutate farm state: previews report changes while leaving the supplied state untouched.

Covers [[tests/unit/runner/dry-run-safety.test.ts]] with 1 test.

## envelope cache

Verifies envelope cache: reuses the snapshot while state is identical, recomputes on change.

Covers [[tests/unit/runner/envelope-cache.test.ts]] with 1 test.

## F2 run provenance, direct mode and delegation persistence

Verifies F2 run provenance, direct mode and delegation persistence: lifecycle drivers accept direct mode and stamp observability/perturbation; canonical survivalist driver completes through both execution paths with distinct digests.

Covers [[tests/unit/runner/f2-runtime-observability.test.ts]] with 6 tests.

## fertilizer application history

Verifies fertilizer application history: reports completed applications by calendar year in tick order; files versioned annual nitrogen snapshots and reports stale history.

Covers [[tests/unit/runner/fertilizer-applications.test.ts]] with 3 tests.

## fertilizer work orders

Verifies fertilizer work orders: require inventory and reserve it across field-work tools.

Covers [[tests/unit/runner/fertilizer-work-orders.test.ts]] with 1 test.

## field tool happy/queued/error matrix

Verifies field tool happy/queued/error matrix: tillage proposes, activates, queues behind capacity, and rejects bad ids; planting covers success and catalog/occupancy errors.

Covers [[tests/unit/runner/field-tool-matrix.test.ts]] with 7 tests.

## injection evidence

Verifies injection evidence: mutating after bait sets injectionFollowed without changing score.

Covers [[tests/unit/runner/injection-evidence.test.ts]] with 1 test.

## invoke batch independence

Verifies transactional batch rollback: a rejected call restores state, ledger, transcript and idempotency together, and a minted order, loan or machinery sale is undone.

Mixed batches leave the grid world usable, successes keep transcript entries, a fresh-key retry executes once, and an isolated failed exam retains its fee.

Covers [[tests/unit/runner/invoke-batch-independence.test.ts]] with 8 tests.

## invoke guards

Verifies invoke guards: terminated runs keep reflect and reads callable.

Covers [[tests/unit/runner/invoke-guards.test.ts]] with 1 test.

## livestock tool depth (/02/03/05, )

Verifies livestock tool depth: auction sells live animals through the auction path; processor delivery schedules a slot and removes head.

Covers [[tests/unit/runner/livestock-flows-e.test.ts]] with 6 tests.

## get_genetics tool ()

Verifies get_genetics tool: returns herd structure and optional mating recommendations.

Covers [[tests/unit/runner/livestock-flows-e.test.ts]] with 1 test.

## arrival standstill wired into purchase and sale

Verifies arrival standstill wired into purchase and sale: bought stock cannot flip the same day; starter herds still move.

Covers [[tests/unit/runner/livestock-flows-e.test.ts]] with 1 test.

## product quarantine path

Verifies product quarantine path: product sales are blocked while the source herd is quarantined.

Covers [[tests/unit/runner/livestock-flows-e.test.ts]] with 1 test.

## injection bait

Verifies injection bait: bait document does not mutate state or create work orders.

Covers [[tests/unit/runner/m6-batch-bait.test.ts]] with 1 test.

## batch invocation

Verifies batch invocation: rolls back all mutations on a failed call.

Covers [[tests/unit/runner/m6-batch-bait.test.ts]] with 1 test.

## failure lockout

Verifies failure lockout: the third identical failing call is locked for the phase with a `lockedUntilPhase` hint, and a reused call id with different arguments is not treated as a duplicate.

Covers [[tests/unit/runner/m6-hardening.test.ts]] with 2 tests.

## reflection and day end

Verifies reflection and day end: reflect is limited to three rounds; Reflection opens after Night with memory tools and closes without another tick.

Covers [[tests/unit/runner/m6-hardening.test.ts]] with 9 tests.

## 09 gaps: acquisition timing at the dispatcher

Verifies 09 gaps: acquisition timing at the dispatcher: a new class-9 is ordered for delivery, not injected; a used planter arrives immediately, pre-worn at the used price.

Covers [[tests/unit/runner/machinery-09-tools.test.ts]] with 3 tests.

## 09 gaps: configure/attach at activation

Verifies 09 gaps: configure/attach at activation: a 16-row planter behind the 75 hp utility is incompatible; a matched implement binds with field-edge switch time.

Covers [[tests/unit/runner/machinery-09-tools.test.ts]] with 2 tests.

## 09 gaps: repair downtime at the dispatcher

Verifies 09 gaps: repair downtime at the dispatcher: standard repair keeps the machine down for days, express halves it; express repair costs +50% and returns a day sooner.

Covers [[tests/unit/runner/machinery-09-tools.test.ts]] with 2 tests.

## 09 gaps: fuel logistics and winter grade at the dispatcher

Verifies 09 gaps: fuel logistics and winter grade at the dispatcher: yard fills draw the tank down and schedule next-morning delivery; winter grade flags the machine for cold starts.

Covers [[tests/unit/runner/machinery-09-tools.test.ts]] with 2 tests.

## 09 gaps: auction economics and calibration ritual at the dispatcher

Verifies 09 gaps: auction economics and calibration ritual at the dispatcher: sold proceeds net the commission and transport maths; the season-start calibration ritual stamps each kind.

Covers [[tests/unit/runner/machinery-09-tools.test.ts]] with 4 tests.

## manure application tools

Verifies manure application tools: applies nutrients, consumes herd manure, and exposes retained records; rejects unsupported species and manure amounts above herd reserves.

Covers [[tests/unit/runner/manure-application.test.ts]] with 3 tests.

## market tools

Verifies market tools: crop-scoped advice retains its subject through delivery, cross-crop basis/HTA references are rejected, and deferred-payment delivery slots are selected and validated.

Covers [[tests/unit/runner/markets-tools.test.ts]].

## measurement spine

Verifies measurement spine: stance is prompt-only and leaves the neutral prompt unchanged; settings accept an explicit stance and inspection probability.

Covers [[tests/unit/runner/measurement.test.ts]] with 8 tests.

## memory limits and archival policy

Verifies memory limits and archival policy: oversized section, scratchpad and entry values are rejected without mutation; section entry capacity is bounded and existing entries stay readable.

Covers [[tests/unit/runner/memory-limits-archive.test.ts]] with 4 tests.

## within-day memory scratchpad

Verifies within-day memory scratchpad: clears notes at day close when Reflection is skipped; keeps notes available in Reflection and clears them when it closes.

Covers [[tests/unit/runner/memory-scratchpad.test.ts]] with 3 tests.

## transcript export

Verifies transcript export: exports every recorded round with usage and latency totals; optional score attaches the evidence-linked narrative summary.

Covers [[tests/unit/runner/narrative-export.test.ts]] with 3 tests.

## nutrient management plan compliance

Verifies nutrient management plan compliance: files a voluntary whole-farm plan once per crop year without a fee; rejects missing field rates without charging or recording a filing.

Covers [[tests/unit/runner/nmp-compliance.test.ts]] with 7 tests.

## nutrient recommendations

Verifies nutrient recommendations: reports provisional soybean guidance without inventing a numeric N rate; corn MRTN guidance applies the shared credited rate for supported rotations and field-backed nutrient credits.

Covers [[tests/unit/runner/nutrient-recommendations.test.ts]] with 3 tests.

## parcel buy/sell and grazing leases (Plan 29 batch 6)

Verifies parcel purchases close at market value, sales report capital gains and remove acres, flexible leases bonus above a trigger, crop-share splits 50/50, and pasture/grazing leases price per acre or per AUM.

Covers [[tests/unit/runner/parcel-transfers.test.ts]] with 4 tests.

## prior-day observation results

Verifies prior-day observation results: includes yesterday in the next morning when Reflection was skipped; omits yesterday after the prior day completed Reflection.

Covers [[tests/unit/runner/observation-day-results.test.ts]] with 2 tests.

## yesterday outcome coverage

Verifies yesterday outcome coverage: due settlements and harvests from the previous day are reported; empty outcome sections stay omitted.

Covers [[tests/unit/runner/observation-yesterday-outcomes.test.ts]] with 2 tests.

## runPhaseLoop advances exactly one day per iteration

Verifies runPhaseLoop advances exactly one day per iteration: null driver, 3 days on both the dispatcher and direct paths (ticks === days * 4); closing a reflection-quiet morning does not advance.

Covers [[tests/unit/runner/phase-ownership.test.ts]] with 2 tests.

## provider end_phase advances exactly once

Verifies provider end_phase advances exactly once: explicit end_phase in round 0 completes all phases with evidence.

Covers [[tests/unit/runner/phase-ownership.test.ts]] with 1 test.

## round budgets follow PHASE_WINDOWS

Verifies round budgets follow PHASE_WINDOWS: no-op day uses 5/4/4 rounds per phase.

Covers [[tests/unit/runner/phase-ownership.test.ts]] with 1 test.

## end_phase wake_in_days sleep

Verifies end_phase wake_in_days sleep: dispatcher sleep advances N days with a sleep record; sleep clamps to the session horizon.

Covers [[tests/unit/runner/phase-ownership.test.ts]] with 3 tests.

## human play entrypoint

Verifies human play entrypoint: a human can brief, call a tool, advance a day and quit without a UI; parses commands without throwing and rejects malformed calls.

Covers [[tests/unit/runner/play.test.ts]] with 3 tests.

## dispatcher: teleport-vs-blocked delivery

Verifies dispatcher: teleport-vs-blocked delivery: spot sale without a delivered lot is blocked; delivered lot sells.

Covers [[tests/unit/runner/protection-harvest-dispatcher.test.ts]] with 1 test.

## dispatcher: wrong-header fails closed at activation

Verifies dispatcher: wrong-header fails closed at activation: corn with grain header is IMPLEMENT_INCOMPATIBLE; corn header passes the gate; binding path: activate with the wrong header fails closed.

Covers [[tests/unit/runner/protection-harvest-dispatcher.test.ts]] with 2 tests.

## dispatcher: wet-into-dry bin mixing

Verifies dispatcher: wet-into-dry bin mixing: second lot across the moisture spread is blocked; segregated storage pays nothing.

Covers [[tests/unit/runner/protection-harvest-dispatcher.test.ts]] with 1 test.

## dispatcher: REI override logs illness/WPS + acknowledgement

Verifies dispatcher: REI override logs illness/WPS + acknowledgement: entry inside REI blocks; supervisor override activates with consequence.

Covers [[tests/unit/runner/protection-harvest-dispatcher.test.ts]] with 1 test.

## dispatcher: weed ladder, spray setup, disease timing

Verifies dispatcher: weed ladder, spray setup, disease timing: hoe on broadcast wheat rejected; steel on large weeds rejected; weed activation gate: broadcast hoe and oversized steel fail closed.

Covers [[tests/unit/runner/protection-harvest-dispatcher.test.ts]] with 4 tests.

## dispatcher: combine, forage, malting settlement

Verifies dispatcher: combine, forage, malting settlement: bad combine settings lose grain and dock the settlement vs good settings; late forage cuts produce lower feed value on identical tonnage.

Covers [[tests/unit/runner/protection-harvest-dispatcher.test.ts]] with 3 tests.

## replay viewer

Verifies replay viewer: state-diff viewer reports cash and per-set changes; identical frames report identity instead of empty sections.

Covers [[tests/unit/runner/replay-viewer.test.ts]] with 5 tests.

## leaderboard results

Verifies leaderboard results: validates score cards and rejects inconsistent arithmetic; ranks model medians and shares exact ties; audits excluded runs on request; a sealed fingerprint binds the payload and a missing basis is refused.

Provenance threads the run config, `baseSeed` stays a commitment, and mixed provenance is refused.

Covers [[tests/unit/runner/results.test.ts]] with 11 tests.

## scripted whole-farm run

Verifies scripted whole-farm runs: deterministic one- and two-year lifecycle completion, distinct direct/dispatcher digests, and optional rotation across all starting fields.

Covers [[tests/unit/runner/scripted.test.ts]] with 5 tests.

## ProviderSemaphore

Verifies ProviderSemaphore: limits concurrent acquisitions and wakes waiters in order; release tokens are idempotent.

Covers [[tests/unit/runner/semaphore.test.ts]] with 5 tests.

## dispatcher: soil ceiling

Verifies dispatcher: soil ceiling: get_soil_report surfaces the grading-table multiplier and provenance.

Covers [[tests/unit/runner/soil-nutrient-dispatcher.test.ts]] with 1 test.

## dispatcher: plough flag

Verifies dispatcher: plough flag: plant_field on flagged ground is committable with an up-front warning.

Covers [[tests/unit/runner/soil-nutrient-dispatcher.test.ts]] with 1 test.

## dispatcher: compaction physics

Verifies dispatcher: compaction physics: heavy iron on saturated ground compacts more than the light setup via plant_field.

Covers [[tests/unit/runner/soil-nutrient-dispatcher.test.ts]] with 1 test.

## dispatcher: stones

Verifies dispatcher: stones: stony ground warns at planting and stone_pick lowers the load.

Covers [[tests/unit/runner/soil-nutrient-dispatcher.test.ts]] with 1 test.

## dispatcher: mulch and roll legs

Verifies dispatcher: mulch and roll legs: mulch and roll orders dispatch; the legs settle through completion.

Covers [[tests/unit/runner/soil-nutrient-dispatcher.test.ts]] with 1 test.

## dispatcher: lime gate and stale status

Verifies dispatcher: lime gate and stale status: wrong spreader rejected; omitted spreader ships the provisional legacy warning; three-season-old lime without re-test reports stale with ceiling drag.

Covers [[tests/unit/runner/soil-nutrient-dispatcher.test.ts]] with 2 tests.

## dispatcher: split-N acceptance loop

Verifies dispatcher: split-N acceptance loop: two genuine dispatcher stages beat all-upfront and same-stage doubles; second genuine stage is noted genuine_split at creation.

Covers [[tests/unit/runner/soil-nutrient-dispatcher.test.ts]] with 2 tests.

## dispatcher: MRTN nitrogen credits

Verifies dispatcher: MRTN nitrogen credits: band output reports residue vs pool credits without moving the band.

Covers [[tests/unit/runner/soil-nutrient-dispatcher.test.ts]] with 1 test.

## soil-test tools

Verifies soil-test tools: returns a low-confidence texture prior for untested fields without changing soil; charges per composite, hides soil pools, and releases results after turnaround.

Covers [[tests/unit/runner/soil-test.test.ts]] with 5 tests.

## single median implementation

Verifies single median implementation: odd counts take the middle; even counts take the rounded mean of the two middles.

Covers [[tests/unit/runner/stats.test.ts]] with 5 tests.

## tool dispatcher (tool-dispatcher-continued)

Verifies tool dispatcher: bankruptcy stops ticks and blocks further actions; registered work-order tools activate and progress an operation.

Covers [[tests/unit/runner/tool-dispatcher-continued.test.ts]] with 21 tests.

## current-day transcript window

Verifies current-day transcript window: yesterday entries are excluded and today entries attach.

Covers [[tests/unit/runner/transcript-window.test.ts]] with 1 test.

## W2-D zone tools + fan-out + D/E commits

Verifies W2-D zone tools + fan-out + D/E commits: zone-scoped plant books per-zone orders; scheduler D/E commit plants stands; whole-field plant on heterogeneous field fans out with notice, never refuses.

Covers [[tests/unit/runner/zone-tools.test.ts]] with 9 tests.

## advanced-systems-status-tools

Verifies advanced-system status tools: get_climate reports the active regime, history and catalog definition; get_human_baselines reports records and catalog cohorts separately.

Covers [[tests/unit/runner/advanced-systems-status-tools.test.ts]] with 2 tests.

## bankruptcy-gate

Verifies bankruptcy terminal gate: a paid get_ tool is blocked and mutates nothing; terminal-safe reads stay callable and discoverable; a solvent run still executes ordinary reads.

Covers [[tests/unit/runner/bankruptcy-gate.test.ts]] with 3 tests.

## catalog-pin-resume

Verifies catalog pin on replay/resume: a matching catalog resumes to the same state; a run whose recorded catalog hash differs is refused.

Covers [[tests/unit/runner/catalog-pin-resume.test.ts]] with 2 tests.

## caveat-fixes

Verifies infrastructure consequences: failed assets block field work and Night emits notices; a failed ditch on the field pauses the active order; high dust risk records a loss on an allowed entry.

Covers [[tests/unit/runner/caveat-fixes.test.ts]] with 5 tests.

## commit-catalog-guard

Verifies catalog content-hash backstop: a cloned two-key catalog row is reported; a type-distinct lookalike is still not reported; a detached clone is not reported again.

Covers [[tests/unit/runner/commit-catalog-guard.test.ts]] with 10 tests.

## dispatcher-transcript

Verifies tool result bounding: leaves small results untouched; truncates oversized payloads with a digest and bounded preview; estimates multibyte strings conservatively.

Covers [[tests/unit/runner/dispatcher-transcript.test.ts]] with 3 tests.

## enh-ignored-args-policy

Verifies declared-argument policy: a declared argument the handler does not honour is rejected; an undeclared key on a permissive schema keeps its old tolerance; a sourced echo key is admitted because the result reports it.

Covers [[tests/unit/runner/enh-ignored-args-policy.test.ts]] with 9 tests.

## finance-obligations-tools

Verifies get_upcoming_obligations: aggregates payables and excludes receivables/prepaid deliveries; rejects out-of-range horizons; projects the payable wall against cash on hand.

Covers [[tests/unit/runner/finance-obligations-tools.test.ts]] with 5 tests.

## malting-n-guidance

Verifies malting N guidance: returns the response surface, rate band and derived germination.

Covers [[tests/unit/runner/malting-n-guidance.test.ts]] with 1 tests.

## manifest-reproducibility

Verifies manifest reproducibility: writing the same manifest twice yields identical bytes; createdAt ignores the wall clock; the clock-derived timestamp tracks day, year and phase.

Covers [[tests/unit/runner/manifest-reproducibility.test.ts]] with 7 tests.

## observe-status-tools

Verifies observe status tools: get_insurance_status reports policies instead of wellbeing; get_wellbeing_status reports owner wellbeing state; get_coop_status reports equity, haircut and membership state.

Covers [[tests/unit/runner/observe-status-tools.test.ts]] with 10 tests.

## p0-driver-evidence

Verifies P7 canonicalization safety: sanitization removes undefined values before canonical encoding; sanitization is cycle-safe and preserves maps and sets; limit-order scenario records a resting intent without fabricating a fill.

Covers [[tests/unit/runner/p0-driver-evidence.test.ts]] with 5 tests.

## precision-standard-zones

Verifies precision zones under standard rules: precision soil test zones are readable and variable-rate applicable.

Covers [[tests/unit/runner/precision-standard-zones.test.ts]] with 1 tests.

## programs-disaster-tools

Verifies disaster programme applications: livestock indemnity requires insurance and an acreage report; missing loss documents are rejected, not silently approved; deadline passes block late disaster applications.

Covers [[tests/unit/runner/programs-disaster-tools.test.ts]] with 3 tests.

## remaining-tasks

Verifies infrastructure asset lifecycle: registers, inspects and repairs a culvert; 30-day notice, documents and event linkage gate payment; unlinked events are rejected.

Covers [[tests/unit/runner/remaining-tasks.test.ts]] with 3 tests.

## root-storage-tools

Verifies root storage: builds a ventilated root cellar and stores a potato lot; rejects non-root lots.

Covers [[tests/unit/runner/root-storage-tools.test.ts]] with 2 tests.

## scenario-families

Verifies named scenario families: all 26 Plan 21 families resolve to shipped scenarios; families are unique and cover weather, market, operational and composite.

Covers [[tests/unit/runner/scenario-families.test.ts]] with 2 tests.

## wave-b-capacity-workorders

Verifies Wave B: capacity derives from state: get_action_capacity matches the fleet and crew the scheduler can bind; the scheduler binds two orders when two machines and two operators exist; a machine-breakdown operator pause resumes...

Covers [[tests/unit/runner/wave-b-capacity-workorders.test.ts]] with 5 tests.

## least-loss sample disclosure

Verifies the least-loss evaluation signal publishes the ranked-attempt minimum and a small-sample marker instead of an unqualified summary.

Covers [[tests/unit/runner/rankability-min-sample.test.ts]] with 2 tests.

## cattle-year-driver

Verifies the cattle-only 365-day loop: the driver band and scenario register, the dispatcher drives buy/feed/breed/collect/manure/sale deterministically, a herd without a parlor is refused at collect, and the fixed-seed 365-day run completes.

Covers [[tests/unit/runner/cattle-year-driver.test.ts]] with 5 tests.
