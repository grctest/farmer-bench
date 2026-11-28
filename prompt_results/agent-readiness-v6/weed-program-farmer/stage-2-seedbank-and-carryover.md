# Stage 2 — Seedbank and carryover

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`createAgronomySystem` into `advanceWeedSeedbank`/`decayHerbicideCarryover`; escape/control events, cover-crop effects, organic-matter decay, per-tick vs per-day units, year-boundary persistence.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | status projection exposes trajectory. | source-verified |
| Reachable | derived from field state. | source-verified |
| Executed | Night tick calls seedbank/carryover helpers. | source-verified |
| Effective | seedbank/carryover persist to field quality. | source-verified |
| Observable/recoverable | projection read at `observability.ts:427`. | source-verified |
| Settled/durable | cross-year state persisted. | source-verified |
| Repeatable/economical | multi-season trajectory deterministic. | source-verified |

## Complete trace
- **Tool/action and schema:** field-status read with projection.
- **Handler:** `tools/registry/observability.ts:427`.
- **Engine mutation:** `soil.ts#advanceWeedSeedbank` / `#decayHerbicideCarryover` at Night.
- **Scheduler/Night caller:** tick domain pass.
- **Persisted state/invariants:** bounded seedbank/carryover.
- **Observation/alert:** projection in status.
- **Ledger/NAV:** none.
- Exact symbols: src/farmbench/engine/agronomy.ts#createAgronomySystem; src/farmbench/engine/soil.ts#advanceWeedSeedbank / #decayHerbicideCarryover / #projectWeedSeedbank:1158.

## Positive path
Apply control passes; assert seedbank falls and projection reflects it.

## Negative / guard path
Let escapes compound; assert seedbank rises across seasons.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
