# Stage 4 — First cut — cut-flower farmer (v6 re-run)

**Verdict:** Functional (source-only). Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `harvest_field` | harvest registry / `createOperationWorkOrder` | M/A/E | source-verified |
| Effective | `flowerHarvestReady`, `flowerCutWindowAllows`, `createFlowerCuttingState` | `engine/flower-contract.ts` | flowering + catalog window + cut count | source-verified |
| Executed | `applyFlowerHarvestCompletion` | `engine/crop-completion.ts` | single settlement site, unique provenance lot | source-verified |
| Durable | `assertStateInvariants` | `engine/state/invariants.ts:995-1032` | flower stand requires cut ledger | source-verified |

## Trace

A first cut consumes the correct stand fraction, mints a unique lot with a `bunch` unit (not `bu`), writes field history once per crop year, and increments `cutsThisYear` while resetting the stand to `planted` with restored quality for a non-final cut. `lat.md/flowers.md:23-27` documents the single settlement site and the re-check at completion. The invariant hub rejects a flower stand without a cut ledger (`invariants.ts:999-1001`). No open finding at this stage.

Finding link: none.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `FLOWER_CROP_IDS`, `applyFlowerHarvestCompletion`, `flowerCoolingGate`, `buyerStandingBlock`, `flower_cull`, `harvestGradeForCrop`. Historical stage analysis above is retained.
