# Stage 10 — NAV and resale (`flower_grading_line`)

Verdict: **partially functional** for adjacent lines; **not functional** for the named line. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Capital → NAV | `buildProcessingLine` appends a `StructureState` with `resaleValueCents = capitalCents` | `engine/value-added-processing.ts:539–551` |
| Bouquet line NAV | capital 1,800,000¢ counted once via `computeNav.structures` | `value-added-processing.ts:147`; `engine/scoring.ts:540–698` |
| Postharvest flower bench NAV | `buildPostharvestLine` appends a structure with resale = capital | `engine/postharvest.ts:372–382` |
| Inventory NAV | Finished lots valued at `consumedValue + cost`; `computeNav.inventory` reads lot values | `value-added-processing.ts:696–700`; `scoring.ts:540–553` |
| Resale authority | Structure sale uses condition-scaled resale and caller-proof auction math (`lat.md/tool-plumbing`, committed-artifact; source in `tools/registry/structures.ts`) | source-verified |
| Invariants | Line caps and value consistency checked in `assertStateInvariants` | `engine/state/invariants-extra.ts:131, 867` |

## Complete trace

- **Tool/action**: `build_processing_line`, `sell_structure`, `get_nav`-style readouts.
- **Registration/availability**: structure sale is machinery domain; line build is field_work.
- **Execution**: one structure per kind; `ALREADY_INSTALLED` prevents a duplicate asset.
- **Scheduler/Night**: condition/write-down handled by shared structure systems.
- **Persisted state/invariants**: structures and lots persist across ticks.
- **Observation**: `get_value_added_status` exposes line ids and batches; NAV readout bucketed.
- **Ledger/NAV settlement**: purchase posts `equipment` debit / `cash` credit; no double count of proceeds and asset because a sale removes the structure.
- **Exact fix**: when adding `flower_grading_line`, give it a profile `capitalCents` so `buildProcessingLine` creates the NAV structure automatically; add an invariant assertion that a flower line structure exists for each owned line.
- **Positive regression**: building the line increases `computeNav().structures` by exactly its capital and the ledger records one matching debit.
- **Negative regression**: a duplicate build returns `ALREADY_INSTALLED` with unchanged NAV and cash.
