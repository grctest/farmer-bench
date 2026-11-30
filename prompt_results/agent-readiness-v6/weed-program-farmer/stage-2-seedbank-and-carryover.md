# Stage 2 — Seedbank and carryover (weed-program farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`createAgronomySystem` into `advanceWeedSeedbank` and `decayHerbicideCarryover`: escape/control events, cover-crop effects, organic-matter decay, per-tick vs per-day units, cross-year persistence.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Status reads expose seedbank projection (`observability.ts:427`). | source-verified |
| Reachable | Requires field state and agronomy system. | source-verified |
| Executed | `advanceWeedSeedbank:1135` called at `:1185,1197`; `decayHerbicideCarryover:1210`. | source-verified |
| Effective | Control/escape inputs change seedbank; decay by organic matter/units. | source-verified |
| Observable/recoverable | Projection read discloses seedbank trajectory. | source-verified |
| Settled/durable | Seedbank/carryover persist across year boundary; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Night updates once per tick; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** status reads; no direct write tool (Night-driven).
- **Registration/availability:** observability entries; `TOOL_REGISTRY:579`.
- **Handler:** no synchronous handler; Night systems own mutation.
- **Engine mutation:** `soil.ts#advanceWeedSeedbank:1135` (`1185,1197`), `#projectWeedSeedbank:1159`, `#decayHerbicideCarryover:1210`.
- **Scheduler/Night caller:** live Night caller confirmed; projection read at `observability.ts:427`.
- **Persisted state/invariants:** seedbank per field, carryover; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** none.
- **Exact symbols:** `src/farmbench/engine/soil.ts:1135,1159,1185,1197,1210`; `src/farmbench/tools/registry/observability.ts:427`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`.

## Positive path
Apply control passes; assert Night seedbank declines and projection matches live state.

## Negative / guard path
Escape events; assert seedbank rises. Guard: units are per-tick vs per-day as implemented; no caller-supplied override is trusted.

## Findings raised in this stage
None (L-41-3 fixed).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/application-constraints.ts#weedChargeMemo`, `src/farmbench/engine/application-constraints.ts#WEED_CHARGE_MEMO_MARKER`, `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`. Historical stage analysis above is retained; no runtime probe was run.
