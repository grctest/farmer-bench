# Stage 12: Profit and repeatability

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, `sell_spot(signalRef)`. |
| Exported schema | No caller-set economics. |
| Registration / availability | Registered once; second request works with fresh advice and new lag. |
| Handler / dispatcher | New `requestKey` per day/topic; new signal with `dueAt`/`expiresAt`. |
| Engine mutation | Fee and signal persist; sale uses bounded multiplier. |
| Scheduler / Night caller | `finance-system.ts:146` delivers each cycle. |
| Persisted state / invariants | Bounded `adviceRequestKeys`/`deliveredSignals` survive ticks. |
| Observation / alert | Fee, band, freshness disclosed. |
| Ledger / NAV settlement | Fee posts per fresh request; sale posts bounded cash. |
| Exact source symbols | `info-advice.ts:399-407,544-563`; `market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:68`. |

## Stage-specific reality

A second request works with fresh advice and a new 1-day lag. Economically, reconciling the 50,000¢ cost against a correctly timed sale (including a low-accuracy report) requires a fixed-seed A/B, which was not run. The 100 bps cap and non-price advisory-only behavior mean value cannot be inferred from a scripted reference or a single seed. Technical support and economics are reported separately.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Second cycle fresh | `info-advice.ts:399-407` | source-verified | full |
| Cap bounds value | `market-advice.ts:68,451-454` | source-verified | full |
| Profitability not established | no probe | not verifiable | not claimed |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **MA-01 (High)** / **MA-04 (Medium)** — limit effective advice value; economics **Not verifiable**.

## Stage verdict

Technical repeatability holds; economic viability needs a fixed-seed A/B and is not claimed.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
