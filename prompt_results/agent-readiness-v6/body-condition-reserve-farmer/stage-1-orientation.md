# Stage 1: Orientation — body-condition-reserve-farmer

## Stage verdict

Partially functional (Medium BC-02)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `get_herd_status`/`get_observation`/`track_condition` registrations | source-verified |
| Reachable | Herd prerequisites, animal-care/forage domains | source-verified |
| Executed | Status handler reaches real read | source-verified |
| Effective | Condition/history/trend/cover/freeze published; tiers hidden in standard | source-verified |
| Observable | Key readouts present; worst tier absent (BC-02) | source-verified |
| Settled | Read-only stage | source-verified |
| Repeatable | Trend year-aware | source-verified |

## Trace (source-verified)

Condition, history, trend, reserve days, quality, freeze state and next actions are discoverable, but worst hunger/thirst tier and affected-head counts are only present in realism per-head detail (BC-02). `feed_livestock` enabling tool is gone (BC-01 closed).

## Positive path

A watched herd shows BCS trend and cover days in `get_herd_status`.

## Negative / guard path

A short standard herd shows no worst-tier or affected-head view (BC-02).

## Exact source symbols

- `tools/registry/foundation.ts#herdStatus`
- `engine/livestock-reserves.ts#hungerTierForShare#thirstTierForShare`
- `engine/observe.ts#buildObservation`

## Stage finding

**BC-02 (Medium):** worst-tier/affected-head view missing in standard.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) BC-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Historical stage analysis above is retained; no runtime probe was run.
