# Stage 5 — Settlement (information → priced decision → NAV)

Claim class: source-verified; break-even arithmetic source-derived.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `get_advice` (`tools/registry/info-advice.ts`), `sell_spot` with `signalRef`, `price_hta` with `signalRef` (`events-markets.md#Contracts and futures`; `marketing-contracts.ts:742`) |
| Reachable | Pass | Pending request → lag-delayed delivery (`advanceAdviceNight`, `market-advice.ts`) → `adviceSaleDecision(state,signalRef,current):458-481` resolves only persisted fresh signals; unknown/stale reject before cash moves (`markets-tool-sell-spot.ts:157-167`) |
| Executed | Pass | `adviceSalePriceMultiplier:496-506` bounded by `ADVICE_SALE_PRICE_CAP_BPS=100` (1%) (`:68,521-529`); applied to engine price in `sell_spot` (`markets-tool-sell-spot.ts:628-635`), memo echoes signal (`adviceSaleMemo:484-486`). Basis/HTA rails: `adviceBasisLockDecision/adviceHtaDecision:641-663` consumed in `marketing-contracts.ts:742` |
| Effective | **Partial (F110-01 narrowed)** | Priced payoff exists but: (a) ≤1% per sale; (b) `adviceSaleDecision` checks freshness only — no crop/subject match, so a corn price signal can move a soybean sale (bounded drift vs that crop's price); (c) delivered signal is not consumed/deleted on use — reusable within 3-day freshness across lots (grep: no deletion in sell path); (d) value is request-time noisy truth, drift vs current price may be staleness not edge |
| Observable/recoverable | Pass | Provisional immediate read labelled non-decision-usable; delivered signal publishes `expiresAt` vs `signalExpiry`, cap, accuracy, `standingEffect:'none'`; stale→`STALE_ADVICE` |
| Settled/durable | Pass | One sale ledger posting with memo suffix; purchase debits reconcile via cash (stage 1); sensor residual in NAV ≤ cost; subscriptions expensed (no residual) |
| Repeatable/economical | Weak | Break-even (source-derived): market_news 24,000¢ + market_terminal 12,000¢ = 36,000¢ insurance; at max +1% need ≥3.6M¢ of sales per signal to recover — before advice visit fees (waived only if covered). Sensor stacking floors at 0.15 noise, cap stays 1% regardless of fidelity bought |

## Trace

`buy_sensor/subscribe` (cash out) → `get_advice` captures fidelity (stage 2) → Night delivery → agent passes `signalRef` to `sell_spot`/`price_hta` → `adviceSaleDecision` → multiplier ≤1% → effective price → ledger sale + memo → `computeNav` (cash realized; sensor residual only). This refutes the prompt's un-narrowed F110-01 wording ("no handler…") for the price-advice rail, while stages 3–4 remain read-only/unbound.
