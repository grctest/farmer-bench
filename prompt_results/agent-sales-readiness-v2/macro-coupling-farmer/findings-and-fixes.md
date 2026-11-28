# Findings and fixes — Macro-coupling farmer

Evidence classes: **source-verified** (file/symbol + live caller), **runtime-probed** (Node 26 TS-transpile loader, seed 1), **committed-artifact** (reference-year baseline). No bun: no full dispatcher probe; no model provider invoked.

## Summary table
| ID | Severity | Finding | Stage | Status |
|---|---|---|---|---|
| F-01 | High | Energy leg hard-coded to zero at every production caller | 2,4,6 | OPEN |
| F-02 | High | Published lens cash delta does not exercise beta pass-through | 8 | OPEN |
| F-03 | Medium-High | FSA calibrated reference is not the coupling baseline | 1,5 | OPEN |
| F-04 | Medium | Supplier price-shock event omitted from the read quote | 1,6 | OPEN |
| F-05 | Low | Raw schema JSON still lists a rejected caller price (filtered live) | 7 | PARTIALLY FIXED |
| — | Info (works) | Commodity leg, close derivation and settlement are live | 1-4,6,8 | VERIFIED |

---

## F-01 — High — Energy leg hard-coded to zero at every caller
- **Evidence (source-verified + runtime-probed):** betas are real (`input-market.ts:58-65`), but `macroAdjustedUnitPriceCents` is called with three args at `input-market.ts:706-710`, `market-input-quote.ts:73-77`, `machinery.ts:1178-1182`; `energyMovePct` defaults 0. Probe: `1000 diesel +10 commodity → 1010` vs `+10 energy → 1070`.
- **Effect:** Diesel/chemical quotes ignore up to 60% of advertised pass-through.
- **Fix:** Define a seeded energy reference and thread it to all three callers; disclose per-leg contribution cents.
- **Stage docs:** [stage-2-beta-table.md](stage-2-beta-table.md), [stage-4-adjusted-quote.md](stage-4-adjusted-quote.md), [stage-6-live-wiring.md](stage-6-live-wiring.md)

## F-02 — High — Published lens does not exercise beta pass-through
- **Evidence (source-verified + committed-artifact):** `marketLens('macro-coupling-farmer','market.corn price',540,310)` + `sell_spot` (`lifecycle-drivers-environmental.ts:1065-1068`); artifact +14,952c `pass:true`, no proxy flag.
- **Effect:** A zero-beta engine passes the same gate.
- **Fix:** Add a beta-led paired counterfactual with an indexed input purchase; flag proxy lanes and regenerate the artifact.
- **Stage doc:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-03 — Medium-High — FSA calibrated reference is not the coupling baseline
- **Evidence (source-verified):** `FSA_CALIBRATED_REFERENCE_CENTS.corn = 442` (`calibrated-finance.ts:281-286`) consumers are `engine/fsa.ts`, `engine/programs.ts`, `tools/registry/programs.ts`; coupling uses `priceProfiles.corn.basePriceCents` (500 fallback / catalog base).
- **Effect:** Documented calibration does not ground the macro path; agent sees an unlabeled base.
- **Fix:** Declare one baseline, expose it with `sourceId` in the quote, add a calibration band if FSA is intended.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-5-calibration.md](stage-5-calibration.md)

## F-04 — Medium — Supplier price shock omitted from the read quote
- **Evidence (source-verified + runtime-probed):** `input-market.ts:715-732` applies 20%/25% on a seeded draw (`supplierQuotedUnitPriceCents(500,100,true,25) → 625`); `market-input-quote.ts:70-77` does not. Only `fuel_terminal` flagged.
- **Effect:** Observed and paid input prices can diverge.
- **Fix:** Share one seeded quoter between read and order paths; flag a fertilizer supplier if needed.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-6-live-wiring.md](stage-6-live-wiring.md)

## F-05 — Low — Raw schema JSON lists a rejected caller price (PARTIALLY FIXED)
- **Evidence (source-verified + runtime-probed):** raw `input-schema-fallbacks.json` lists `priceCents` under `sell_spot`; `fallbackArgKeysFor('sell_spot')` removes it and the handler echoes `ignoredArgs`.
- **Effect:** Source/provider-schema parity drift only.
- **Fix:** Regenerate raw JSON from the TS filter and pin parity.
- **Stage doc:** [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## Info (works) — Commodity leg, close derivation, settlement live
- **Evidence:** `commodityReferenceMovePct(560,500) → 12` (runtime-probed); evening-only `stepMarketPrices`; order cost posts ledger.
- **Fix:** Preserve while fixing F-01/F-02/F-03.

## Now-fixed / removed since the prior sweep
- Beta table is no longer a stub — real per-input coefficients are published; defect narrowed to missing energy threading.
- Live schema caller-price finding resolved; retained only as F-05 parity nit.
- No stale caller claims kept: all named helpers have verified live callers.

## Recommended fix order
1. F-01 energy threading → 2. F-02 lens proxy → 3. F-03 baseline disclosure → 4. F-04 read/order parity → 5. F-05 schema parity.
