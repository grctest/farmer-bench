# Findings and fixes — Advice-rumour-price-signal farmer

Evidence classes: **source-verified**, **runtime-probed** (Node 26 TS loader, seed 1), **committed-artifact**. No bun: no full dispatcher probe; no model provider invoked.

## Summary table
| ID | Severity | Finding | Stage | Status |
|---|---|---|---|---|
| F-01 | High | Published lens does not exercise advice or rumours | 8 | OPEN |
| F-02 | Medium-High | Rumours are observation-only by construction | 1,4,6 | OPEN |
| F-03 | Medium | Only price topics affect settlement | 6 | OPEN |
| F-04 | Medium | Advice accuracy table provisional and uncalibrated | 2,4 | OPEN |
| F-05 | Low | Schema allowlist keeps ignored option caller price expressible | 7 | OPEN |
| — | Info (works) | Advice observation, nightly delivery and ±1% sale bridge are live | 3,5,6 | VERIFIED |

---

## F-01 — High — Published lens does not exercise advice or rumours
- **Evidence (source-verified + committed-artifact):** `marketLens('advice-rumour-price-signal-farmer','market.corn price',525,310,['verified-signal','rumour'])`; artifact +16,452c `pass:true`, no proxy flag.
- **Effect:** A dead advice layer passes the gate.
- **Fix:** Add an advice-led counterfactual with a real `signalRef`; flag proxy lanes and regenerate the artifact.
- **Stage doc:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-02 — Medium-High — Rumours are observation-only
- **Evidence (source-verified):** `RumourItem.stateChange:false` (`info-network.ts:185-199`); only `get_observation` emits them (`observe.ts:318`); `sell_spot` accepts only advice `signalRef`.
- **Effect:** Published rumour accuracy/bias/lag cannot improve an executed sale.
- **Fix:** Define a bounded rumour-to-signal bridge or document rumours as colour.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-4-rumour-reliability.md](stage-4-rumour-reliability.md), [stage-6-signal-to-sale.md](stage-6-signal-to-sale.md)

## F-03 — Medium — Only price topics affect settlement
- **Evidence (source-verified):** `adviceSalePriceMultiplier` returns 1 unless `topic === 'price'` (`market-advice.ts:438-455`); paid basis/HTA/options/supply-shock reads stay advisory.
- **Effect:** Buyers of non-price advice get no executed effect.
- **Fix:** Add bounded per-topic bridges or relabel those reads advisory-only.
- **Stage doc:** [stage-6-signal-to-sale.md](stage-6-signal-to-sale.md)

## F-04 — Medium — Accuracy table provisional and uncalibrated
- **Evidence (source-verified):** `info-network.ts:46-52` labels accuracy/bias "provisional and unverified"; no band consumes realized hit rates; rumour seed-1 confidence often 0.02–0.07 (runtime-probed).
- **Effect:** Published weights cannot be trusted as decision weights.
- **Fix:** Add a source calibration band and provisional-tag the values in observations.
- **Stage docs:** [stage-2-source-table.md](stage-2-source-table.md), [stage-4-rumour-reliability.md](stage-4-rumour-reliability.md)

## F-05 — Low — Schema allowlist keeps ignored caller price expressible
- **Evidence (source-verified):** `PRICE_ARGS_USED_BY_TOOL` (`input-schema-fallbacks.ts:270-281`) lists `underlyingPriceCents` for `open_option`/`settle_option`, but handlers override from `marketPrice` (`advanced-systems.ts:888-897`).
- **Effect:** Agent can waste a call on an ignored price.
- **Fix:** Remove the entries and regenerate JSON with a parity gate.
- **Stage doc:** [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## Info (works) — Advice observation, nightly delivery, ±1% sale bridge live
- **Evidence (runtime-probed + source-verified):** analyst accuracy 0.6/bias 0.1 → value 650 with coarse band; `advanceAdviceNight` wired; `sell_spot` applies multiplier ≤1.01.
- **Fix:** Preserve while fixing F-01/F-02/F-03.

## Now-fixed / removed since the prior sweep
- **Named suspect seam RESOLVED:** published accuracy/bias/lag now drive a real sale effect via `adviceSalePriceMultiplier`; the prior "cosmetic advice" finding is removed.
- Registry reachability confirmed for both `infoAdviceToolEntries` and `infoValueToolEntries`; no dead-tool claim retained.

## Recommended fix order
1. F-01 lens proxy → 2. F-02 rumour bridge/relabel → 3. F-03 topic bridges → 4. F-04 calibration → 5. F-05 schema parity.
