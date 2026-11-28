# Stage 5 — Repeat cuts — cut-flower farmer

Verdict: **Functional (source-only)**. Evidence: **source-verified**; runtime behavior **not runtime-probed**. Audit control: seed 1 (not executed), ruleset `standard`, opening scenario `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | repeat `harvest_field` | `engine/flower-contract.ts#flowerCutCycleForYear`, `FlowerCuttingState` | persisted `cutsThisYear` authority | source-verified |
| Executed | non-final cut reset | `crop-completion.ts:1393-1418` | stand reset to `planted`, GDD 0, quality 1, `cutsThisYear+1` | source-verified |
| Effective | final cut | `crop-completion.ts:1377-1392` | stand cleared, field history written once per crop year with cumulative bunch yield | source-verified |
| Effective | unique lots | `crop-completion.ts:1367` `L-${order.id}` | each cut order mints a distinct lot id | source-verified |
| Settled | cut count ceiling | `flowerStandHarvestReady` / `flowerHarvestReady` | refuses a cut past the catalog window/count | source-verified |

## Trace

- **Exposed / reachable:** each scheduled cut re-enters `harvest_field` and is re-gated at completion.
- **Executed / effective:** `cutsThisYear` increments and the stand is reset rather than terminated until `expectedCutsPerYear` is reached — the core repeat-cut contract.
- **Observable:** cut count is persisted on the stand; no dedicated cut-count readout (see zone folder ZO-05).
- **Settled / durable:** counter survives reset and is scoped by `yearIndex`.
- **Repeatable:** a second/third cut follows the same function; guard paths fail closed.

## Gaps

- No runtime replay; a fixed-seed dispatcher probe would be required to claim runtime success (not authorized).

## Verdict rationale

This is the strongest stage: repeat-cut semantics are fully present in source with persisted counters, unique lots and a terminal cut. "Functional" is qualified as source-only.
