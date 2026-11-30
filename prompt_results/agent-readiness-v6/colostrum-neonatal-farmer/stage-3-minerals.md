# Stage 3: Minerals — colostrum-neonatal-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `manage_livestock action=minerals` with aliases | source-verified |
| Reachable | Inventory lots, herd | source-verified |
| Executed | `mineralBalancingDose`/`applyMineralTick` at Night | source-verified |
| Effective | Flags derived from state, not caller-asserted | source-verified |
| Observable | `mineralStatus` in `herdStatus` | source-verified |
| Settled | Inventory consumption posted | source-verified |
| Repeatable | Bounded records | source-verified |

## Trace (source-verified)

Flags are derived from state (`mineralStatus`) rather than caller assertions (CN-B closed); balancing doses consume inventory lots and Night ticks correct real flags.

## Positive path

A deficient herd is corrected after a balanced dose.

## Negative / guard path

A herd with no deficiency shows no flags and consumes no mineral.

## Exact source symbols

- `engine/livestock-nutrition.ts#mineralBalancingDose#applyMineralTick`
- `tools/registry/foundation.ts#herdStatus`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
