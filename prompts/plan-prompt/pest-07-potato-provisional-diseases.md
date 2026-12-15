# Prompt: potato PVY and blackleg (provisional) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the provisional potato diseases `potato_pvy` and `potato_blackleg` (420/360 degree-days, 3,800/3,200¢ per acre, 0.55/0.5 efficacy, 30/28% max loss)**. The question is whether **these two profiles** are simulated end to end: whether their provisional provenance is visible, whether the first-match late-blight path shadows them, whether any live pressure path reaches potato state, and whether the advisory helpers are honestly labelled.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/precision-agronomy.md` — Pest pressure; Beneficial insects; Vertebrate pests; Seeded pressure.
- `lat.md/crops.md`, `lat.md/weather.md` — Soil, yield, leaf wetness, GDD and weather driving pressure.
- `lat.md/compliance-trade.md` — Application label checks, resistance and weed-tool economics.
- `lat.md/enterprise-economics.md`, `lat.md/scoring.md`, `lat.md/finance-night.md` — Treatment cost, settlement and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Advisory and field-work tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for potato pvy and blackleg (provisional) is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season growing potatoes where two provisional diseases sit behind late blight. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent checks profile provenance, tries to surface each disease through scouting, and verifies that any claimed loss is real or honestly reported as unimplemented. The diseases are pressure and loss state, not a strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for potato pvy and blackleg (provisional)

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these pest-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and profile.** These are two distinct provisional `PEST_PROFILES` keys, `potato_pvy` (10/30 °C, 420 degree-days, no leaf-wetness threshold, 3,800¢/acre, 0.55 efficacy, 0.3 max loss) and `potato_blackleg` (7.2/27 °C, 360 degree-days, 14 h wetness, 3,200¢/acre, 0.5 efficacy, 0.28 max loss). Verify each key resolves separately and that both are tagged provisional and shadowed by the first-match `potato_late_blight` path (source comment at `pests.ts:428-430`). Report a single collapsed profile as a finding.

2. **Pressure and infection model.** Verify `pestDegreeDaysForDay`, `leafWetnessHours` (rain `min(24, precip×2.5)`, dew `min(10, max(0,12−tMin)/100×humidity×1.5)`) and `diseaseInfectionPressure` (`thermal × wetness × canopy × (0.6 + 0.4×inoculum)`, default wet threshold 12) produce a seeded, bounded pressure for `potato_pvy / potato_blackleg` on potato.

3. **The advisory-only trap.** Verify from source which of `pestDegreeDayPressure`, `pestDailyGrowth`, `pestLossBand`, `projectResistanceTrajectory` and `pestTreatmentDecision` have production callers: `pestDailyGrowth` and `projectResistanceTrajectory` are advisory-only (the `field-work-advisory.ts#pestEpidemiologyAdvice` path and tests), while `pestLossBand` also feeds `pestSettlementEconomics` and `pestDegreeDayPressure`/`pestTreatmentDecision` feed observation, advisory and threshold-alert paths. An audit that counts these as working loss or resistance settlement is wrong; an audit that finds the live path missing is correct. For `potato_pvy / potato_blackleg`: both are provisional and sit behind the first-match late-blight path.

4. **Live settlement path.** Verify `advancePestPressure` (called from `agronomy.ts`), `diseaseInfectionPressure` via `crop-zones.ts`, and `sclerotiniaDiseasePressure` via `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` where applicable actually change the persisted crop/zone quality or yield for `potato_pvy / potato_blackleg`, not just an advisory figure.

5. **Economic threshold and treatment.** Verify `economicThresholdPressure = clamp(cost / (cropValue × maxLoss × efficacy))` is live (it sets the vertebrate pressure floor) and that any treatment through a spray work order respects label, PHI/REI/buffer and calibration gates and charges 3,800 / 3,200¢/acre from state. A caller-supplied efficacy or cost is a finding.

6. **Crop loss and quality.** Verify the pressure that survives treatment reaches the persisted lot quality or harvested yield for potato, that a severe `potato_pvy / potato_blackleg` outbreak visibly lowers grade or bushels, and that the loss is settled at every sale outlet rather than only in a report.

7. **Resistance across seasons.** Verify `resistanceFactorAfterSpray` (`RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, +0.05 tank-mix conflict) is live in `agronomy.ts` and `spatial-nutrients-spray-health.ts`, while `projectResistanceTrajectory` remains advisory; confirm repeated same-mode sprays on potato persist a real penalty or honestly report the gap.

8. **Beneficial and wildlife interaction.** Verify `beneficialSuppression`/`cropRelevantBeneficialSuppression` (the live path) and `wildlifeFieldFactor` interact with the same pressure, and that the documented `beneficialFieldFactor` scouting helper is correctly treated as advisory rather than settlement.

9. **Observation and alerts.** Verify scouting observations, `scout_field`, `buildObservation` and any threshold alert disclose the current pressure, the economic threshold, the stage window and the next enabling tool (a spray work order or a beneficial release); a hidden outbreak is agent friction.

10. **Failure modes and recovery.** Enumerate an out-of-stage pest, insufficient cash for treatment, a blocked label/PHI window, a weather-washed spray, an untreated outbreak, a caller-forged efficacy and a duplicate treatment. Verify each rejection is specific, non-destructive and recoverable without minting a lot or cash.

11. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season with `potato_pvy / potato_blackleg` pressure through scouting, treatment cost 3,800 / 3,200¢/acre, the yield/grade saved versus the loss taken, and resistance carryover. Repeat a second season on potato to prove pressure and resistance state persist and `assertStateInvariants` holds. Report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/pests.ts#PEST_PROFILES`, `#pestDegreeDaysForDay`, `#leafWetnessHours`, `#diseaseInfectionPressure` — that `potato_pvy / potato_blackleg`'s profile and pressure math are seeded and bounded.
- `src/farmbench/engine/pests.ts#pestDegreeDayPressure`, `#pestDailyGrowth`, `#pestLossBand`, `#projectResistanceTrajectory`, `#pestTreatmentDecision`, `src/farmbench/tools/registry/field-work-advisory.ts` — that advisory-only helpers are correctly labelled and not credited as settlement.
- `src/farmbench/engine/agronomy.ts#advancePestPressure`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure`, `src/farmbench/engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement` — that the live pressure path reaches persisted crop state.
- `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `#weedToolDecision`, `#WEED_TOOL_ECONOMICS`, `src/farmbench/engine/beneficials.ts#beneficialSuppression`, `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` — that resistance and biological interactions are production paths.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that pressure and loss survive the tick and year boundary.

## 5. Scope guardrails

Keep scope on the single `potato_pvy / potato_blackleg` pressure and its host crops potato. Audit crops, weather, sprayers, beneficials and labour only where a pest action directly depends on them. The pure advisory helpers are a documented gap to expose, not a defect in this prompt. For `potato_pvy / potato_blackleg`: both are provisional and sit behind the first-match late-blight path.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/pests/potato-provisional-diseases/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre`, `src/farmbench/engine/pests.ts#pestSettledValueFactor`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`.
Changed files: `src/farmbench/engine/pests.ts`, `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/crop-completion-harvest.ts`.
Resolved in current source (do not re-report as open):
- The 'all helpers advisory-only' premise is stale: `pestSettlementEconomics` reaches harvest, `pestObservationAlerts` publishes, and `agronomy.ts#fieldMoaResistance` compounds resistance through `resistanceFactorAfterSpray` (the `projectResistanceTrajectory` projection itself stays advisory).
- V-04 is resolved: alert crop value now comes from `pestCropValueCentsPerAcre` and is reused by settlement at `crop-completion-harvest.ts:1396`.
- V-05 is resolved: `pestSettledValueFactor` applies the profile loss factor at settlement; `MIN_SUPPRESSION` is the shared beneficial-suppression floor.
Remaining caveat: the degree-day band remains advisory-only (V-03) and economic viability was not runtime-probed.
