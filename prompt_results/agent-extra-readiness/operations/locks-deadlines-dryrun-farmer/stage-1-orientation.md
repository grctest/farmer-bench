# Stage 1 - Orientation

Before acting, the agent reads `get_observation` (`src/farmbench/tools/registry/observe.ts:337`), which returns `src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:3336`), plus the dispatcher-attached round/lock telemetry.

## Deadlines

- `Observation.deadlines: DeadlineObservation[]` (`observe.ts:2870`) carries `id`, `kind`, `dueYearIndex`, `dueDay`, `daysUntil`, `amountCents`, optional `enablingTool`, late-planting `lateTiers`, `replantTool`, `severity` and `affectedIds` (`observe.ts:1759-1780`).
- Named deadlines are built from persisted state in `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`observe-alerts.ts:512`): open/pending contracts, plus other named seams. Each `enablingTool` is validated with `validateRegisteredToolReference` (`src/farmbench/engine/enabling-tool-integrity.ts:158`) and dropped when it does not resolve, so the agent is never pointed at a nonexistent tool.
- The forced-window deadline is validated the same way in `buildObservation` (`observe.ts:3588-3607`).
- Payables/obligations use a short horizon while contracts and filings use a wider one (comment at `observe-alerts.ts:499-507`), matching `lat.md/tools.md#Observations`.

## Active locks

- `get_observation` is the only read that receives lock state: `withObservationRounds` (`src/farmbench/tools/tool-codes.ts:122`) is attached in `dispatcher.ts:1559-1564` with `sessionOperatorTelemetry(session).phaseLocks` (`dispatcher.ts:589-641`).
- Each `PhaseLockView` reports `tool`, `failureCount`, `clearingPhase` and `expectedRecoveryTick` (`tool-codes.ts:113-118`), computed by `phaseLockRecovery` (`dispatcher.ts:150-159`).

## What works

Orientation surfaces both deadline and lock state before the agent acts; enabling tools are registry-validated.

## What is missing

- Lock state is only on `get_observation`; other reads do not show it. Acceptable, but the agent must remember to ask.
- The documented `rest_until_fit` tool is absent from the registry - finding F2 in [findings-and-fixes.md](findings-and-fixes.md).
