# 01 — Orientation

## Question
Do observations surface deadlines and any active three-strike locks before the agent acts?

## Documented intent
Docs: `lat.md/tools.md#Observations` — deadlines and phase-lock rejections report `lockedUntilPhase`; `lat.md/error-model.md#Tool result codes`.

## Source-verified trace
`engine/observe.ts#buildObservation` projects deadlines, notices and work orders; grep of `observe*.ts` for `lockedCalls`/`lockedUntilPhase`/`failureCounts` returned **no matches**. Locks live only in `session.lockedCalls` (`dispatcher.ts`:285,438).

## Runtime probe
Runtime-probed (`--seed 1`, day 1): `buildObservation` returned 6 deadlines; no lock field present (fresh session had none).

## Verdict
**GAP (Medium):** deadlines are visible, but an active three-strike lock is only discoverable by re-invoking the tool; the agent cannot see it in the briefing before acting.

## Finding and fix
Add an `activeLocks` section to `buildObservation` fed from `session.lockedCalls`.

**Fix:** Medium
