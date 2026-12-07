# Stage 5 — Bunch versus pound inventory

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `harvest_field`, inventory/storage tools | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Reachable | Pass | flower and sunflower both harvestable | `src/farmbench/engine/flower-contract.ts#flowerHarvestReady` |
| Executed | Pass | flower lot in `bunch`; sunflower oilseed lot in `lb`/`bu` |
| Effective | Pass | mass paths convert bunches explicitly; `bu` never applied to flower | `src/farmbench/engine/postharvest.ts:241-278`, `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock:283-304` |
| Observable/recoverable | Pass | explicit `NON_BUSHEL_LOT` rejection |
| Settled/durable | Pass | integer bunch quantity |
| Repeatable/economical | Not verifiable | no probe | — |

## Trace
- **Tool/schema:** harvest and storage tools.
- **Registration/availability:** registered.
- **Handler:** harvest completion (`applyFlowerHarvestCompletion` vs grain path).
- **Engine mutation:** flower lot `unit: bunch`; oilseed lot weight unit.
- **Scheduler/Night caller:** Night decay per handling class.
- **Persisted state/invariants:** `handlingClass: ornamental` validated (`invariants-sensing-marketing-water.ts:192-196`).
- **Observation/alert:** inventory readout.
- **Ledger/NAV:** per-lot value.
- **Source symbol:** `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `#isRootWeightUnit`.

## Stage verdict
**Fully functional (source-verified).** Units stay distinct and integer, and no `bu` fallback converts a bunch lot.
