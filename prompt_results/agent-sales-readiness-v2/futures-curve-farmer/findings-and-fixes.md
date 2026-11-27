# Findings and fixes — Futures-curve farmer

Re-derived from current source. Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.

Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Published lens does not exercise a futures curve | 8 |
| F-02 | Medium-High | No roll action and no expiry-aware futures fee | 5,6 |
| F-03 | Medium | Term structure is opt-in but not observable before trade | 1,2 |
| F-04 | Medium | Maintenance enforcement ignores expiry | 3 |
| F-05 | Info (works) | Named spot-entry seam is fixed: entry and mark are expiry-dependent | 2-4,7 |

---

## F-01 — High — Published lens does not exercise a futures curve

- **Evidence:** `marketLens` sets spot 545/305; artifact +14,950c pass true, no proxy flag.
- **Effect:** A spot-only engine would pass the curve lens.
- **Fix:** Add curve-led counterfactual and flag proxy lanes.
- **Stage docs:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-02 — Medium-High — No roll action and no expiry-aware futures fee

- **Evidence:** No futures roll symbol in `src/`; `CONTRACT_FEE_BANDS` says futures out of scope (`calibrated-finance.ts:33-34`).
- **Effect:** A carry trade cannot realize a separate fee/spread leg.
- **Fix:** Add `roll_futures` with a published band and single posting.
- **Stage docs:** [stage-5-fee-bands.md](stage-5-fee-bands.md), [stage-6-roll-carry.md](stage-6-roll-carry.md)

## F-03 — Medium — Term structure is opt-in but not observable before trade

- **Evidence:** `buy_futures` defaults `deliveryDay` to the current day; no curve read tool returns the ladder.
- **Effect:** Agent cannot compare near/deferred safely.
- **Fix:** Add `get_futures_curve` read tool.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-2-entry-price.md](stage-2-entry-price.md)

## F-04 — Medium — Maintenance enforcement ignores expiry

- **Evidence:** `enforceFuturesMaintenance` uses spot (`market-system.ts:988-990`) while marks/expiry use `futuresMarkPriceCents`.
- **Effect:** Deferred hedge can be called on spot P&L.
- **Fix:** Reuse one expiry-aware mark.
- **Stage docs:** [stage-3-position-fields.md](stage-3-position-fields.md)

## F-05 — Info (works) — Named spot-entry seam is fixed: entry and mark are expiry-dependent

- **Evidence:** Probe q30 463/q200 441 from spot 462; mark converges 441→435; caller cannot set price.
- **Effect:** The core curve mechanic is live.
- **Fix:** Preserve while fixing F-01/F-02.
- **Stage docs:** [stage-2-entry-price.md](stage-2-entry-price.md), [stage-3-position-fields.md](stage-3-position-fields.md), [stage-4-deferred-quote.md](stage-4-deferred-quote.md), [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## Recommended fix order

1. **F-01** — Published lens does not exercise a futures curve.
2. **F-02** — No roll action and no expiry-aware futures fee.
3. **F-03** — Term structure is opt-in but not observable before trade.
4. **F-04** — Maintenance enforcement ignores expiry.

## Stale or absent symbols recorded

- F-01: Published lens does not exercise a futures curve
- F-02: No roll action and no expiry-aware futures fee
- F-03: Term structure is opt-in but not observable before trade
- F-05: Named spot-entry seam is fixed: entry and mark are expiry-dependent
