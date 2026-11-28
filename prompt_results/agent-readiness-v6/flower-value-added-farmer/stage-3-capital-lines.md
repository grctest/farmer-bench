# Stage 3 — Capital lines — flower value-added farmer

Verdict: **Functional (source-only)**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `build_postharvest_line`, `build_processing_line` | `engine/postharvest.ts#buildPostharvestLine`, `engine/value-added-processing.ts#buildProcessingLine` | single registrations | source-verified |
| Reachable | line kinds | `engine/value-added-processing.ts#PROCESSING_LINES` | bouquet/wreath/dried_flowers kinds among others | source-verified |
| Effective | capital / capacity | `capitalCents`, `capacityKgPerDay` | capital posted, NAV-bearing structures, daily capacity | source-verified |
| Settled | unique ids / cash gate | `value-added-processing.ts`, `tools/registry/value-added-processing.ts#valueAddedToolEntries` | unique line ids and cash prerequisites | source-verified |

## Trace

- **Exposed / reachable:** flower-capable processing lines are buildable.
- **Executed / effective:** capital posts and capacity applies; no runtime replay.
- **Settled / durable:** lines are NAV-bearing; invariants cover value-added state.
- **Repeatable:** line construction is idempotent by unique id.

## Gaps

- None specific to line construction; VA-06 concerns prices, not line capital.

## Verdict rationale

Capital lines are source-complete; "functional" is qualified as source-only.
