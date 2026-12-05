# 07 Sale and profit — precision agronomy

**Stage verdict: Partially functional (technical) / Not verifiable (economic).** Runtime not re-probed.

| Outlet / reconciliation item | Source path | Evidence |
|---|---|---|
| `sell_spot` | `markets-tool-sell-spot.ts`; engine quote + `settledLotPriceCents` | Caller prices cannot mint (quote-capped, ignoredArgs); advice signal (≤+1% within 100bps cap, fresh only) is the one priced information inlet at sale (`market-advice.ts#adviceSaleDecision`, lat marketing-channels) |
| `sell_direct` | `market-channels.ts` | Standing-scaled premium, capacity, labour; same settled-price cap |
| `sign_marketing_contract` / forwards | `markets.ts`; `marketing-contracts.ts` | Bands clamped, shortfall payable real; collections Nightly |
| Sensor costs | `buy_sensor` debit; NAV residual ≤ cost (`scoring.ts:237` via `sensorResidualCents(kind)`) | Buying cannot mint NAV (residual conservative by kind; F08-07 mapping note) |
| Subscription costs | `subscribe` debit, 365d prepaid; no residual | Pure cost unless agent acts on better signals |
| Imagery costs | order 90k–180k + prescription 45k debits `professional_fees`/`labor` | Benefit only via VRI effective-mm settlement (uniform factor, F08-05) |
| Trial/scout costs | setup 5,000c+40c/ac/rep; scout 1,500c+25c/ac; owner hours consumed (phase caps can block same-day alternatives) | No revenue line; decision value unproven in-horizon (F08-01) |
| Yield benefit channels that *are* priced | Spray efficacy scouting **boolean** (`scoutingEfficacyFactor(hasRecentScouting)`); VRI effective water; soil-test nitrate credit (real N flux, once); beneficial/wildlife suppression factors | Precision *per se* (noise multiplier) priced only in trial CI width and observation bands (F08-02) |
| Ledger/NAV | All debits balanced via `postLedgerEntry`; `scoreFarmRun` includes cash/inventory/structures/sensor residual; receivables from grants/contracts in NAV buckets | source-verified mechanisms |

## Economic conclusion
Source-derived: a full information stack (weather station 65,000c + soil probe 24,000c + subscriptions ~18,000–60,000c/yr + satellite imagery 90,000c×N + prescriptions 45,000c×N + trials/scouts) easily exceeds 200,000c/yr before any yield effect. Priced benefit channels exist (nitrate credit avoids some N purchase *if* agent reduces rate; VRI can save/redistribute water; advice ≤1% sale shift) but none is guaranteed by the engine to exceed spend, and the precision multiplier itself has no settlement price (F08-02). No fixed-seed data-driven persona profit run was found in audited material. **Economic viability: Not verifiable** — not disproven, not proven.

## Repeatability
Second information cycle: sensors persist (multi-year lifetimes), subscriptions expire at 365d and must be re-bought (`pruneExpiredSubscriptions`, no auto-renew found), imagery orders retained ≤12 (13th order → `RECORD_CAP_EXCEEDED` with no eviction path found in `orderImagery` — agent must wait? orders never pruned in code read; this is a friction note folded into F08-08 fix), trials capped 12 retained. Invariants for info state are asserted in `invariants-extra.ts` (consultation/letters/sensors seams per lat).
