# Stage 3 - Seed

Verdict: **Fully functional**.

Goal: order catalog seed with quantity, variety/seed-lot options and `refugeAcres`/`refugeTotalAcres`; trace `refugeOrderGate`, next-morning delivery, saved-trait licensing and `relicense_seed` recovery; schema expresses refuge aliases; caller attestations cannot replace persisted seed identity.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Order tool | `order_input` (`src/farmbench/tools/registry/inputs.ts:158`), `M/A/E` | source-verified |
| Refuge gate | `refugeOrderGate` (`src/farmbench/engine/input-market.ts#refugeOrderGate`) echoes caller refuge args as `ignoredArgs` and checks the persisted refuge seam against `REQUIRED_REFUGE_PCT` 20% | source-verified |
| Refuge read | `seedOrderRefugeCheck` reports `refugeChecked`/`refugeCompliant` and a non-gating `SEED_REFUGE_SHORTFALL` notice | source-verified |
| Caller authority | a caller-supplied `refugeAcres` cannot satisfy the gate | source-verified |
| Delivery | next-morning `input_delivery`; `deliverDueInputOrders` applies it | source-verified |
| Seed identity | seed lots carry variety, program, treatment, contamination; `requireSeedInventoryForPlantOrder` refuses planting without real seed | source-verified |
| Saved-trait licence | stewardship audit blocks saved trait seed with a fine; `relicense_seed` is the recovery tool (`inputs.ts:516`) | source-verified |

## Gate Results

All applicable gates pass: refuge is persisted-state-derived and seed identity comes from inventory.

No findings at this stage.
