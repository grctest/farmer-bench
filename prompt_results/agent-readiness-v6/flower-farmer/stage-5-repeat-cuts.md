# Stage 5 — Repeat cuts — cut-flower farmer (v6 re-run)

**Verdict:** Functional (source-only). Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Effect | Evidence |
|---|---|---|---|---|
| Effective | persisted `FlowerCuttingState` | `engine/flower-contract.ts`, `invariants.ts:995-1032` | cut count/cycle across resets and year boundary | source-verified |
| Executed | second/third cut | `applyFlowerHarvestCompletion` (`crop-completion.ts`) | per-cut labour via `postFlowerCutLabour` (`engine/labor.ts`) | source-verified |
| Effective | `flowerBunchesToPounds`, `flowerEnterpriseBudget` | `flower-contract.ts`, `engine/flower-enterprise.ts` | nutrient/residue/cooling mass, per-cut budget | source-verified |
| Durable | `assertHistoryAndGradedLots` | `engine/state/invariants-extra.ts:1910` | lots survive ticks | source-verified |

## Trace

The persisted cut counter is the single authority shared by whole-field and zoned harvest: `flowerHarvestReady` refuses a cut outside the window or after the annual cut count, and non-final cuts reset the stand rather than terminating it as a grain harvest would. Each cut books published crew hours/wages once per crop-year-cut key (`postFlowerCutLabour`) and mints a unique bunch lot; `flowerEnterpriseBudget` aggregates settled revenue and labour/cooler costs by crop. No open finding at this stage.

Finding link: none.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `FLOWER_CROP_IDS`, `applyFlowerHarvestCompletion`, `flowerCoolingGate`, `buyerStandingBlock`, `flower_cull`, `harvestGradeForCrop`. Historical stage analysis above is retained.
