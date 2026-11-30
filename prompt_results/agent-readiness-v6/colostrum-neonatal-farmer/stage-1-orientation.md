# Stage 1: Orientation — colostrum-neonatal-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `get_herd_status`/`get_observation` registrations | source-verified |
| Reachable | Herd/livestock prerequisites | source-verified |
| Executed | Status handler reaches real read | source-verified |
| Effective | Due births, dystocia risk, newborns, colostrum window/minerals published | source-verified |
| Observable | Window + deficiency alerts | source-verified |
| Settled | Read-only stage | source-verified |
| Repeatable | Year-aware birth/window reads | source-verified |

## Trace (source-verified)

Due births, calving dates, dam-side dystocia risk, newborns, colostrum reserve/window and mineral deficiencies are visible before the window closes through public status/observation reads.

## Positive path

An agent sees a newborn with an open two-day colostrum window.

## Negative / guard path

A herd with no newborns shows no due-birth alert.

## Exact source symbols

- `engine/observe.ts#buildObservation`
- `engine/livestock-nutrition.ts#colostrumStatus`
- `tools/registry/foundation.ts#herdStatus`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
