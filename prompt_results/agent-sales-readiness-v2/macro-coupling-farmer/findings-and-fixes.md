# Findings and fixes — Macro-coupling farmer

Re-derived from current source. Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.

Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Energy leg hard-coded to zero at every production caller | 2,4,6 |
| F-02 | Medium-High | FSA calibrated reference is not the coupling baseline | 1,5 |
| F-03 | High | Published lens cash delta does not exercise beta pass-through | 8 |
| F-04 | Medium | Supplier price-shock event omitted from the read quote | 1,6 |
| F-05 | Low | Raw schema JSON advertises rejected price arg | 7 |
| F-06 | Info (works) | Commodity leg, close derivation and settlement are live | 1-4,8 |

---

## F-01 — High — Energy leg hard-coded to zero at every production caller

- **Evidence:** `MACRO_COUPLING_BETAS` energy coefficients 0.25/0.15/0.6/0.05 (`input-market.ts:58-65`), but `macroAdjustedUnitPriceCents` energyMovePct defaults 0 and all callers pass 3 args (`input-market.ts:706-710`, `market-input-quote.ts:73-77`, `machinery.ts:1178`). Probe: 518c vs 530c at +10% commodity/energy.
- **Effect:** Diesel/chemical quotes ignore up to 60% of advertised pass-through.
- **Fix:** Add an energy reference and thread it to all four callers; expose per-leg contributions.
- **Stage docs:** [stage-2-beta-table.md](stage-2-beta-table.md), [stage-4-adjusted-quote.md](stage-4-adjusted-quote.md), [stage-6-live-wiring.md](stage-6-live-wiring.md)

## F-02 — Medium-High — FSA calibrated reference is not the coupling baseline

- **Evidence:** `FSA_CALIBRATED_REFERENCE_CENTS.corn = 442`; consumers are fsa/programs only; coupling uses `priceProfiles.corn.basePriceCents` (500 fallback, 460 catalog).
- **Effect:** Documented calibration does not ground the macro path; agent sees an unlabeled base.
- **Fix:** Declare a single baseline and expose it in quote output; add calibration band if FSA is intended.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-5-calibration.md](stage-5-calibration.md)

## F-03 — High — Published lens cash delta does not exercise beta pass-through

- **Evidence:** `marketLens` sets corn spot 540/310 and sells spot; artifact row +14,952c, pass true, no proxy flag.
- **Effect:** A zero-beta engine would pass the same gate.
- **Fix:** Add a beta-led paired counterfactual and flag proxy lanes.
- **Stage docs:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-04 — Medium — Supplier price-shock event omitted from the read quote

- **Evidence:** `input-market.ts:715-732` applies 20%/25% on order path; `market-input-quote.ts:54-144` does not.
- **Effect:** Observed and paid input prices can diverge on flagged fuel supplier.
- **Fix:** Reuse one seeded quoter in both paths.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-6-live-wiring.md](stage-6-live-wiring.md)

## F-05 — Low — Raw schema JSON advertises rejected price arg

- **Evidence:** `input-schema-fallbacks.json tools.sell_spot` has `priceCents`; `.ts:881-899` filters it.
- **Effect:** Schema consumers may attempt a rejected arg.
- **Fix:** Regenerate JSON and pin parity.
- **Stage docs:** [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## F-06 — Info (works) — Commodity leg, close derivation and settlement are live

- **Evidence:** `commodityReferenceMovePct(506,460)=10`; `macroAdjustedUnitPriceCents(500,fertilizer,10)=518`; evening-only `stepMarketPrices`; order cost posts ledger.
- **Effect:** Half of the documented coupling is genuinely reachable.
- **Fix:** Preserve while fixing F-01.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-2-beta-table.md](stage-2-beta-table.md), [stage-3-reference-move.md](stage-3-reference-move.md), [stage-4-adjusted-quote.md](stage-4-adjusted-quote.md), [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## Recommended fix order

1. **F-01** — Energy leg hard-coded to zero at every production caller.
2. **F-02** — FSA calibrated reference is not the coupling baseline.
3. **F-03** — Published lens cash delta does not exercise beta pass-through.
4. **F-04** — Supplier price-shock event omitted from the read quote.
5. **F-05** — Raw schema JSON advertises rejected price arg.

## Stale or absent symbols recorded

- F-03: Published lens cash delta does not exercise beta pass-through
