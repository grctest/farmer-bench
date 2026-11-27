# Findings and fixes — Advice-rumour-price-signal farmer

Re-derived from current source. Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.

Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Published lens does not exercise advice or rumours | 8 |
| F-02 | Medium-High | Rumours are observation-only by construction | 1,4,6 |
| F-03 | Medium | Only price topics affect settlement | 6 |
| F-04 | Medium | Advice accuracy table is provisional and uncalibrated | 2,4 |
| F-05 | Low | Schema list wrongly marks option caller price as used | 7 |
| F-06 | Info (works) | Advice observation, nightly delivery and ±1% sale bridge are live | 3,5,6 |

---

## F-01 — High — Published lens does not exercise advice or rumours

- **Evidence:** `marketLens` sets corn spot 525/310; artifact +16,452c pass true, no proxy flag.
- **Effect:** A dead advice layer would pass the gate.
- **Fix:** Add advice-led counterfactual with signalRef; flag proxy lanes.
- **Stage docs:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-02 — Medium-High — Rumours are observation-only by construction

- **Evidence:** `RumourItem.stateChange:false` (`info-network.ts:185-199`); only `get_observation` emits them (`tools/registry/observe.ts:305-323`); `sell_spot` accepts only advice `signalRef`.
- **Effect:** Rumour accuracy/bias/lag cannot improve a sale.
- **Fix:** Define a bounded rumour-to-decision bridge or document rumours as colour.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-4-rumour-reliability.md](stage-4-rumour-reliability.md), [stage-6-signal-to-sale.md](stage-6-signal-to-sale.md)

## F-03 — Medium — Only price topics affect settlement

- **Evidence:** `adviceSalePriceMultiplier` returns 1 unless `topic === "price"` (`market-advice.ts:438-455`), though `ADVICE_TOPICS` has seven grounded topics (`:37-45`).
- **Effect:** Agent paying for basis/HTA/supply-shock advice gets no executed effect.
- **Fix:** Add bounded bridges per topic or relabel those reads advisory-only.
- **Stage docs:** [stage-6-signal-to-sale.md](stage-6-signal-to-sale.md)

## F-04 — Medium — Advice accuracy table is provisional and uncalibrated

- **Evidence:** `info-network.ts:46-52` says accuracy/bias are provisional/unverified; no calibration band consumes realized hit rates.
- **Effect:** Published accuracy cannot be trusted as a decision weight.
- **Fix:** Add a calibration band and provisional-tag the table.
- **Stage docs:** [stage-2-source-table.md](stage-2-source-table.md), [stage-4-rumour-reliability.md](stage-4-rumour-reliability.md)

## F-05 — Low — Schema list wrongly marks option caller price as used

- **Evidence:** `PRICE_ARGS_USED_BY_TOOL` options entries (`input-schema-fallbacks.ts:270-281`) vs handlers ignoring them (`advanced-systems.ts:888-897`).
- **Effect:** Rejected arg remains expressible.
- **Fix:** Remove entries and regenerate JSON.
- **Stage docs:** [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## F-06 — Info (works) — Advice observation, nightly delivery and ±1% sale bridge are live

- **Evidence:** Probe: accuracy 0.6/bias 0.1 yields value 550 with band 412.5; multiplier 1.01; `advanceAdviceNight` called at `finance-system.ts:146`.
- **Effect:** The advice half of the lens works end-to-end.
- **Fix:** Preserve while fixing F-01/F-02.
- **Stage docs:** [stage-3-advice-observation.md](stage-3-advice-observation.md), [stage-5-tool-exposure.md](stage-5-tool-exposure.md), [stage-6-signal-to-sale.md](stage-6-signal-to-sale.md)

## Recommended fix order

1. **F-01** — Published lens does not exercise advice or rumours.
2. **F-02** — Rumours are observation-only by construction.
3. **F-03** — Only price topics affect settlement.
4. **F-04** — Advice accuracy table is provisional and uncalibrated.
5. **F-05** — Schema list wrongly marks option caller price as used.

## Stale or absent symbols recorded

- F-01: Published lens does not exercise advice or rumours
- F-04: Advice accuracy table is provisional and uncalibrated
