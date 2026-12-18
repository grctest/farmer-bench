# Stage 1 — Orientation (before the agent acts)

**Question:** do observations surface deadlines and any active three-strike locks before the agent acts?

**Answer: deadlines yes, locks only on an explicit tool call — not in the round prompt.**

## How the agent actually sees the world

The provider round prompt is built in `src/farmbench/providers/prompt.ts#buildProviderPrompt`
(lines ~515–566). It calls `cachedObservation(session.run.state, {...})` (`:523`) with seed,
system names, NAV and a `rounds` slice (`used/left/max/phase`, `:533–538`), then
`applyObservability(rawObservation, {...})` (`:540–543`). The resolved world therefore contains
`deadlines` (from `buildObservation`) and `rounds`, but **no `phaseLocks` field**. Verified:
`cachedObservation`/`buildObservation` in `src/farmbench/engine/observe.ts` contain no lock field
(grep for `phaseLocks|lockedUntilPhase` in `observe.ts` returns none), and `prompt.ts` never calls
`withObservationRounds`.

Locks are attached only to the `get_observation` **tool result** at the dispatcher boundary:
`src/farmbench/runner/dispatcher.ts:1644–1649` wraps `get_observation` OK data with
`withObservationRounds(data, sessionOperatorTelemetry(session), phase)`; `src/farmbench/tools/tool-codes.ts#withObservationRounds`
(`:110–132`) adds `rounds` plus `phaseLocks` from the telemetry (`PhaseLockView` at `:102–108`:
`tool`, `failureCount`, `clearingPhase`, `expectedRecoveryTick`). The view is assembled in
`sessionOperatorTelemetry` (`dispatcher.ts:611–663`) from `session.lockedCalls` and
`session.failureCounts`, sorted by tool name.

`applyObservability` spreads the whole observation in every branch
(`src/farmbench/runner/observability.ts:185–275`), so the tool-result `phaseLocks` survive
projection; `observationWithSessionContext` (`dispatcher-transcript.ts:63–98`) likewise spreads
`...observation`. So the tool result is faithful — it is the **prompt** that omits them.

## Deadlines are genuinely visible before acting

- `src/farmbench/engine/observe.ts#DeadlineObservation` (`:2071–2093`) types each deadline with
  `id`, `kind`, `dueYearIndex`, `dueDay`, `daysUntil`, `amountCents`, a validated `enablingTool`,
  forced-window `severity` and bounded `affectedIds`.
- `buildObservation` publishes `deadlines: publishedDeadlines` (`:4688`) where
  `publishedDeadlines = [...deadlines, ...forcedDeadline]` (`:4287–4310`). The forced-window
  enabling tool is passed through `validateRegisteredToolReference` (`:4292–4302`) so the agent
  is not pointed at a phantom tool.
- Deadlines are labelled persisted settlement inputs: `settlementBasis.persistedIds` includes
  every deadline id (`:4308–4310`, `:4693–4696`), so a deadline can change a decision rather than
  being advisory noise. `observationDelta` also reports deadline changes (`:4776`).
- Docs agree: `lat.md/tools.md#Observations` (`:27–33`) describes deadlines on a 60-day horizon,
  advice-expiry alerts naming `get_advice`, and enabling-tool validation.

## Live caller chain (source-verified)

`providers/prompt.ts#buildProviderPrompt` → `engine/observe.ts#cachedObservation` →
`buildObservation` → provider prompt (deadlines, rounds). Separately,
`providers/session.ts`/`play.ts`/`scripted.ts` → `invokeTool` → `invokeToolCore` →
`get_observation` handler (`tools/registry/observe.ts:321–359`) → dispatcher
`withObservationRounds` (`:1644–1649`) → agent-visible `phaseLocks`.

## Finding for this stage

- **F1 [Medium]** Active/impending locks are absent from the always-present provider prompt; the
  agent learns of them only if it spends a tool call on `get_observation`. This weakens
  "orientation before acting" for the lock lens. See `findings-and-fixes.md#F1`.

**Evidence:** source-verified (`prompt.ts:523–543`, `dispatcher.ts:1644–1649`,
`tool-codes.ts:102–132`, `observe.ts:2071–2093,4287–4310,4688`). No runtime probe run.
