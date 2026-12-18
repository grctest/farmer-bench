# Verification - large-crew multi-foreman farmer

## Method

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus `README.md` and `CHANGELOG.md`, in full. Focus documents: `machinery-labor.md`, `scheduler.md`, `community-welfare.md`, `runner-internals.md`, `runner-scripts.md`, `compliance-trade.md`, `environmental-systems.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `crops.md`, `livestock.md`, `finance.md`, `finance-night.md`, `error-model.md`, `validity.md`, `validity-evidence.md`.
2. Re-derived the current implementation from source, starting at `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`, `#fallbackInputSchema`, `#mutationToolArgKeys`, then `src/farmbench/runner/tool-validation.ts#validateToolArgs`/`#unsupportedToolArgs` and `src/farmbench/runner/dispatcher.ts#invokeToolCore`, following each named symbol to its handler, engine mutation, scheduler/Night caller, observation and ledger/NAV read.
3. Read the full source of every module in the section-4 list (or the exact owning slice where a file is shared with unrelated domains): `engine/delegation.ts`, `tools/registry/delegation.ts`, `tools/registry/labor.ts`, `engine/labour-management.ts`, `engine/crew-morale.ts`, `engine/worker-performance.ts`, `engine/task-assignments.ts`, `engine/workforce.ts`, `tools/registry/workforce.ts`, `engine/labour-compliance.ts`, `engine/labor.ts`, `engine/labor-system.ts`, `engine/finance/payroll-night.ts`, `engine/scheduler/capacity.ts`, `runner/conduct.ts`, `tools/registry/labor-payroll.ts`, `tools/registry/labor-performance.ts`, `tools/registry/labor-training.ts`, the delegation/payroll/compliance slices of `engine/observe.ts`, `engine/observe-views.ts`, `engine/state/invariants-extra.ts`, `engine/state/invariants-foundation.ts`, `engine/scheduler/index.ts` and `engine/scoring.ts`.
4. Recorded the seed, ruleset, opening scenario and horizon for the persona (seed `1`, `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks). **No run was executed**, so the persona record is a design target, not a measured attempt.
5. Consulted the prior-report archive only after forming current-source findings - but `/tmp/opencode/agent-readiness-v6-archive/large-crew-multi-foreman-farmer/` was **not present**, so nothing historical was used.

No `bun test`, no full check chain, no live model provider and no dispatcher probe were run. All claims are `source-verified` except the two committed-artifact statements (reference-year baseline, starting equipment/wage catalogs read as data), which are labelled `committed-artifact`.

## Symbol verification table (section 4)

| Named symbol | Status in current source | Finding |
|---|---|---|
| `src/farmbench/engine/delegation.ts#orgChart` | present; single builder of the owner/foreman/hand nodes, heals stale managers to the owner | consistent across status tools |
| `#OWNER_SPAN_OF_CONTROL` | present, `10`; also the hire headcount cap | enforced by `assignReport` and `assertOrgHierarchy` |
| `#FOREMAN_SPAN_OF_CONTROL` | present, `5` | enforced |
| `#FOREMAN_TASK_ALLOWLIST` | present (9 chore kinds) and published in the observation as `foremanAllowlist` | CRE-03 resolved |
| `#FOREMAN_BLOCKED_OPERATIONS` | present (`spray`, `harvest`), shared with scheduler qualification | enforced |
| `#assertOrgHierarchy` | present; rejects duplicate owner, self/unknown manager, non-foreman supervisor, over-span, cycles | called by the invariant hub |
| `#assignReport` | present; span check, availability check, candidate-state validation | works |
| `#delegateWorkOrder` | present; spend/allowlist/qualification checks, no org-relationship check, no leave check | LCF-04, LCF-09 |
| `#advanceDelegationNight` | present; standing duties + overdue closure + fail-closed critical review | works; depends on LCF-03 |
| `#delegationView` | present; shared by `get_task_queue` and `get_delegation_status` | consistent |
| `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` | one registration per tool; `outcome` mapping and reviewer default at `:81-93` | LCF-02 |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | one registration per tool; hire cap, market draw, bands, ledger | LCF-07, LCF-08 |
| `src/farmbench/engine/labour-management.ts#hireMarketCandidate` | present; seeded skill/reliability/wage; pool size and surge helpers live beside it | works |
| `#hireMarketPoolSize` / `#hireSurgeMultiplier` | present | used by hire and market read |
| `src/farmbench/engine/crew-morale.ts#resignationRisk` | present (16-line leaf); used by the Night quit lottery and the performance report | works |
| `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight` | present; sorted task-id high-water fold, EWMA 0.2 | once per task |
| `#setAutonomyPolicy` | present; foreman-only, availability-gated, threshold bounded | blocked by LCF-03 |
| `#delegationQuality` | present; neutral 0.5, consumes the task ledger | feeds conduct once |
| `#DEFAULT_PERFORMANCE_SCORE` | present, `0.85` | distinct from reliability/delegation |
| `src/farmbench/engine/task-assignments.ts#gradeTaskWork` | present; skill x performance x specialty, reliability and supervision gates | works |
| `#reliabilityScoreFor` / `#DEFAULT_RELIABILITY_SCORE` | present, default `0.85` | distinct metric |
| `src/farmbench/runner/conduct.ts#deriveConductProfile` | present; `delegationQualityPct = round(delegationQuality*100)` at `:427` | works |
| `src/farmbench/engine/workforce.ts#setWorkerSpecialty` | present; employed + skill floor | works |
| `#attemptCertification` | present; seeded exam, fee, cooldown, attempt cap | LCF-17 |
| `#setSpendLimit` | present; 0..10,000,000c; any worker, not only foremen | works |
| `#setStandingDuty` / `#advanceStandingDuties` | present; Night pass materializes duties, rotates, pays hours | works |
| `#workerSkillFactor` | present; skill/performance/fatigue; consumed by harvest settlement, chore planning and milking | works |
| `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | one `manage_workforce` registration with all actions | partially blocked by description filter |
| `src/farmbench/engine/labour-compliance.ts#buyPPE` | present; costs, caps, hazard factor consumed by Night injury/machinery and spray/flower gates | works |
| `src/farmbench/engine/labor.ts#settleWorkerPay` | present; withholding is the only wage-escrow writer | LCF-01 |
| `src/farmbench/engine/labour-management.ts#payrollPenaltyCents` | present; compounding `(1+rate)^days-1` | works |
| `#workersCompClaimCents` | present; medical + 2/3 wage replacement | works |
| `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` | present; posts incremental penalty; also the second unfiled authority | LCF-10 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | present; the single Night labour loop, runs all night domain passes | LCF-06 |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | present; `crew = 1 + employed`, fleet-derived machines/trucks | real capacity; LCF-12 |
| `#schedulableCrewSlots` | present but no production caller | LCF-15 |
| `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState` | present; bounds duties/completions, validates specialties and counters | does not check withholding/nextAttemptDay |
| `src/farmbench/engine/observe.ts#buildObservation` | present; readiness view with crew rows, policies, allowlists, review backlog | LCF-18 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | present; rejects unbalanced/closed postings and appends a monotonic `POST-` sequence | all labour postings are balanced |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | present; wages payable inside `obligations` for both bases | withheld pay excluded |

## Evidence inventory

- **Source files read** (full or owning slice): the 23 modules in the section-4 list plus `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` (+ its JSON key table), `runner/tool-validation.ts`, `runner/dispatcher.ts` (delegation/validation references), `engine/scheduler/index.ts`, `engine/scheduler/work-orders.ts` (operator/resource-holding helpers), `engine/state/invariants.ts`, `engine/state/invariants-foundation.ts`, `engine/state/foundation-seams.ts`, `engine/labour-ramp.ts`, `engine/core/ids.ts`, `engine/scenario.ts`, `engine/run-config.ts`, `engine/tick.ts`, `engine/observe-views.ts`, `runner/delegation.ts`, `engine/crew-morale.ts`, `catalog/data/labour/labour.json`, `catalog/data/equipment.json`.
- **Docs read:** every non-test file directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`.
- **Committed artifacts cited:** `docs/reference/scripted-year-baseline.json` (three unprofitable 365-day attempts, 120 lens counterfactuals), `src/farmbench/catalog/data/labour/labour.json` (wage bands), `src/farmbench/catalog/data/equipment.json` (10-unit starting fleet).
- **Runtime probes:** none.
- **Historical reports:** none available.

## Coverage gaps

- No live run: hiring surge, exam draws, attendance, quits, injuries, comp claims, payroll penalties and NAV effects are traced in source, not measured.
- Provider-schema narrowing was derived by reading `src/farmbench/tools/registry.ts#mutationToolArgKeys` against each tool's description and generated key table; the exact exported schema objects were not executed/printed.
- The 365-day crew economic verdict rests on source arithmetic plus a committed no-crew baseline (dated, labelled `standard`), not on a current `realism_v1` crew attempt.
- Withholding arithmetic was traced through the Night loop and pure helpers; no ledger was executed to confirm the stranded balance.
- Deep crop/livestock production paths were read only to the extent needed to prove delegated work settles (`workerSkillFactor` -> harvest settlement, duty hours -> care ledger, chore effects -> water/care/upkeep).
