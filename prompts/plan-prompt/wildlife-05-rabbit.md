# Prompt: rabbit pressure (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: `rabbit` vertebrate pressure (Rabbit, peak day 60, spread 110, active days 0–90, 0.035 damage/animal-day)**. The question is whether **this one animal pressure** is simulated end to end: its seeded seasonal curve, the economic threshold floor, the live `wildlifeFieldFactor` damage path, the controls that suppress it, observation and the economics of control.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/precision-agronomy.md` — Vertebrate pests; Seeded pressure.
- `lat.md/crops.md`, `lat.md/weather.md` — Yield, seasonality and damage windows.
- `lat.md/enterprise-economics.md`, `lat.md/finance-night.md` — Control cost and settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — Wildlife observation and control tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for rabbit pressure is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season dealing with rabbit pressure on a field. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent reads the seasonal observation, compares the threshold to the control cost, installs a control if justified and verifies the damage saved. The animal is pressure and damage state, not a pest-control strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for rabbit pressure

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these vertebrate pest-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and profile.** The vertebrate is `rabbit` (Rabbit, seasonal peak day 60, spread 110, active days 0–90, 0.035 damage/animal-day). Verify `WILDLIFE_PROFILES` loads `rabbit`, `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`, `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100,000` and the observation caps (`MAX_WILDLIFE_CONTROLS_PER_FIELD = 4`, `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12`, `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30`) are bounded.

2. **Seeded seasonal pressure.** Verify `wildlifePressure` uses the `wildlife` stream and a seeded uniform draw × `max(0, 1 − |day−60|/110)` rounded to 2 dp (no baseline term, so a non-season species is genuinely absent), so `rabbit` is reproducible for a fixed seed.

3. **Economic threshold floor.** Verify `economicThresholdPressure` (cost / (crop value × max loss × efficacy)) sets the vertebrate pressure floor and that a below-threshold `rabbit` observation does not silently command a control purchase.

4. **Live damage path.** Verify `wildlifeFieldFactor` (called in `agronomy.ts`) returns exactly 1 when the optional `WildlifeFieldState` seam is absent; when present it applies seeded pressure × per-animal-day damage reduced by active control efficacy, capped at `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`, and feeds `agronomy.ts#fieldPestQuality` as an optional trailing factor. Observation noise must never publish hidden truth. Require the damage to reach the field's yield or lot quality, not only a scouting note.

5. **Control installation.** Verify `WILDLIFE_CONTROLS` and `installWildlifeControl` charge the published cost, enforce `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4`, habituation and duration, and that a control genuinely suppresses `rabbit` in the same damage math.

6. **Observation and alerts.** Verify `wildlifeObservation` (max age 30 days, 12 per field), `wildlifeAlerts` and `buildObservation` disclose the species, pressure, threshold, active controls and the next enabling tool.

7. **Failure modes and recovery.** Enumerate an out-of-season sighting, a stale observation, the four-control cap, insufficient cash, habituation and a duplicate control. Verify each rejection is specific, non-destructive and recoverable.

8. **Profit, invariants and repeatability.** Reconcile a fixed-seed year for `rabbit` through control cost against damage avoided on the host crop, repeat a second season to prove seasonal pressure and controls persist, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES`, `#wildlifePressure`, `#MAX_WILDLIFE_DAMAGE_SHARE`, `#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` — that `rabbit` is a seeded seasonal pressure.
- `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor`, `#economicThresholdPressure`, `src/farmbench/engine/agronomy.ts` — that damage reaches persisted field yield and the threshold floor is live.
- `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS`, `#installWildlifeControl`, `#wildlifeObservation`, `#wildlifeAlerts`, `src/farmbench/engine/tick.ts#runTick` — that controls and observations are bounded and survive the tick.

## 5. Scope guardrails

Keep scope on the single `rabbit` pressure and its controls. Audit crops and tools only where a wildlife action directly depends on them. A damage figure that never reaches the lot is the finding this prompt exists to expose.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/wildlife/rabbit/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/community.ts#neighbourWithinDriftDistance`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/events.ts#activeHazardCount`.
Changed files: `src/farmbench/engine/community.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/observe-alerts.ts`.
Resolved in current source (do not re-report as open):
- WLD-*-09/05 are resolved: `install_wildlife_control` declares the `advisoryOnly` boolean and passes `requireEconomicPayback` true by default.
- WLD-*-03/04 are resolved: `economicThresholdForSpecies` is the single authority and `wildlifeTreatmentDecision` reports acre-scaled totals.
- WLD-*-08 is resolved: an all-zero scout on an unseamed field returns unchanged state.
Remaining caveat: the payback guard still prices the 0.18 cap × exposure days against the per-day damage path, the status/install surface still falls back to hidden pressure on a stale sighting and publishes an exact `fieldDamageFactor`, the seasonal band runs 79 days past the vulnerable window, and the only rabbit control is short-lived, multi-target and decays to ~11% efficacy. Source figures are a 0.18 cap and a baseline-free triangular band. No runtime probe was performed.
