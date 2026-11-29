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
