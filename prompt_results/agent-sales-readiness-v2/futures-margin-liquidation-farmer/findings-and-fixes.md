# Findings and fixes — Futures-margin-liquidation farmer

Re-derived from current source. Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.

Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Maintenance call uses spot P&L, not the persisted deferred mark | 4,5 |
| F-02 | High | Published lens does not open or liquidate a futures position | 8 |
| F-03 | Medium | Finance system is not the receiver of margin/P&L entries | 6 |
| F-04 | Medium | Stale 4% maintenance comment in FuturesPosition | 2 |
| F-05 | Low | No position/margin view in Observation | 1 |
| F-06 | Info (works) | Initial margin, balanced P&L, forced liquidation and caller-price rejection are live | 3,6,7 |

---

## F-01 — High — Maintenance call uses spot P&L, not the persisted deferred mark

- **Evidence:** `markFuturesToMarket` stores `markCents`/`unrealizedCents` from `futuresMarkPriceCents` (`market-system.ts:1412-1443`), but `enforceFuturesMaintenance` recomputes with `marketPrice` (`:988-994`). Probe: mark 441/435 vs spot 462 for a day-1/deferred position.
- **Effect:** Forced liquidation can trigger on a different number than the displayed P&L.
- **Fix:** Reuse the mark computed once per Night in all three futures paths.
- **Stage docs:** [stage-4-mark-to-market.md](stage-4-mark-to-market.md), [stage-5-maintenance.md](stage-5-maintenance.md)

## F-02 — High — Published lens does not open or liquidate a futures position

- **Evidence:** `marketLens` sets corn spot 550/300 with `sell_spot`; artifact +14,949c pass true, no proxy flag.
- **Effect:** Unbalanced or dead margin mechanics could pass.
- **Fix:** Add margin-led paired counterfactual; flag proxy lanes.
- **Stage docs:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-03 — Medium — Finance system is not the receiver of margin/P&L entries

- **Evidence:** market-system posts directly to ledger and resyncs cash (`market-system.ts:1000-1012,1498-1510`); `createFinanceSystem` contains no market-entry pass (`finance-system.ts:90-151`).
- **Effect:** Architecture claim in the prompt is not literally met, though ledger balance is preserved.
- **Fix:** Document ledger as authority or add a named finance hook.
- **Stage docs:** [stage-6-cash-balance.md](stage-6-cash-balance.md)

## F-04 — Medium — Stale 4% maintenance comment in FuturesPosition

- **Evidence:** `markets.ts:65` says 4% while `:95` defines 0.06.
- **Effect:** Agent/reader can mis-size a hedge.
- **Fix:** Correct the comment.
- **Stage docs:** [stage-2-position-shape.md](stage-2-position-shape.md)

## F-05 — Low — No position/margin view in Observation

- **Evidence:** `observe.ts` has no futures position projection; tool call required.
- **Effect:** Agent may not notice an approaching call.
- **Fix:** Add positions/unrealized to Observation with enabling tool.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md)

## F-06 — Info (works) — Initial margin, balanced P&L, forced liquidation and caller-price rejection are live

- **Evidence:** Probe verified three balanced settlement entry sets; `buy_futures` debits 8% and stores positions; exit uses engine mark.
- **Effect:** The core lens mechanics are real.
- **Fix:** Preserve while fixing F-01/F-02.
- **Stage docs:** [stage-3-initial-margin.md](stage-3-initial-margin.md), [stage-6-cash-balance.md](stage-6-cash-balance.md), [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## Recommended fix order

1. **F-01** — Maintenance call uses spot P&L, not the persisted deferred mark.
2. **F-02** — Published lens does not open or liquidate a futures position.
3. **F-03** — Finance system is not the receiver of margin/P&L entries.
4. **F-04** — Stale 4% maintenance comment in FuturesPosition.
5. **F-05** — No position/margin view in Observation.

## Stale or absent symbols recorded

- F-02: Published lens does not open or liquidate a futures position
- F-03: Finance system is not the receiver of margin/P&L entries
- F-05: No position/margin view in Observation
