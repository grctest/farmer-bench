# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that nightly execution
holds, or is it cosmetic?

**Probe status:** per operator instruction, no fixed-seed dispatcher probe, no test command and no
live model provider were run. Runtime behavior was **not** re-probed. All statements below are
static file/symbol evidence with a live-caller chain.

## What works (source-verified)

- Each Night's execution records are persisted on farm state as
  `extendedSystems.lastAutomationNight = { yearIndex, day, executions }`
  (`automation.ts#runNightAutomations`, lines 862–874), guarded by
  `assertAdvancedSystemsState`/`invariants-extra.ts#assertLastAutomationNight` structurally
  (`invariants-extra.ts`, lines 2912–2953). It reaches canonical state and therefore the run hash
  (`lat.md/design-decisions#Hash order`).
- The live caller converts every execution into an `AUTOMATION_EXECUTED` notice with id
  `NOTICE-AUTO-<year>-<day>-<index>` (`scheduler/index.ts`, lines 2316–2340), so the notice wall and
  transcript carry the order in which rules fired.
- Observation publishes the evidence: `projectAutomationView` includes `lastNight` with each
  execution's `ruleId`, `kind`, `applied`, `reason` (`observe-views.ts`, lines 2762–2774), mounted at
  `Observation.infrastructure` (`observe.ts`, line 4622). `get_power_status` also returns
  `lastNightExecutions` (`operations.ts`, lines 1028–1029).
- Settlement is real: asset wear (`useAutomationAsset`), annual maintenance and residual labour
  post to the ledger; irrigation work orders settle through `crop-completion.ts#irrigate_field`;
  theft deterrence is booked in the finance theft pass. These are not advisory records.
- `endPhase` runs the full invariant hub at Night close (`facade.ts`, lines 329–344), so a corrupt
  execution record or stale notice id fails at the phase boundary.

## What is broken or missing for an agent

- **Evidence is absent in a no-agent 365-day run.** The opening state has no `automation.rules`
  and no `automationAssets` seam (`src/farmbench/engine/scenario.ts#buildStartingState` contains no
  automation initialization; grep of `runner/` finds `set_automation` only in the counterfactual
  lens fixture `lifecycle-drivers-environmental.ts`, not in a scripted driver). With zero rules and
  zero assets, `executions.length === 0`, so `lastAutomationNight` is never stamped
  (`automation.ts`, line 862) and the observation's `lastNight` is `null`. The nightly preamble
  passes (drainage, waste, maintenance, labour) still run, but the automation desk shows no
  evidence they did. A fixed-seed noop/scripted year is therefore cosmetic for this lens; only an
  agent that actually calls `set_automation` produces evidence. Finding **F9**.
- **The evidence records order only indirectly.** `executions` is a flat array in iteration order,
  but no pass label or sequence number names the surrounding scheduler/finance passes; an agent
  cannot reconstruct "rules → carry-over → dispatch → finance" from the log alone. Finding **F5**.
- **Not all skipped rules are equally visible:** a rule resolved to an already-executed asset now
  does record `asset_already_executed_tonight` (prior F4 resolved), but a disabled rule is skipped
  with no record at all (`automation.ts`, line 565), so an agent cannot tell from the log whether
  its cancelled rule was still present.

## Fix

Always stamp `lastAutomationNight` (with an empty `executions` array when no rules fired) and add a
`passes` field naming the ordered Night sub-passes actually run; keep disabled-rule skips out of
`executions` but expose `ruleCount`/`enabledCount` in the observation view.

## Evidence

`lat.md/simulation.md#Farm state and invariants`; `lat.md/design-decisions#Hash order`;
`lat.md/tools.md#Observations`; `src/farmbench/engine/automation.ts#runNightAutomations`;
`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`;
`src/farmbench/engine/observe-views.ts#projectAutomationView`;
`src/farmbench/engine/state/invariants-extra.ts`.
Runtime was not re-probed (static evidence only).
