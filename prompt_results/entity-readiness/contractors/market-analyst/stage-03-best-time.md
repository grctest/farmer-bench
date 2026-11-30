# Stage 3: Best time to engage

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice` (lag 1, fee 50,000¢), `sell_spot(signalRef)`. |
| Exported schema | `adviceReadId`, `signalRef`, `expiresAt`, `freshnessDays`. |
| Registration / availability | Registered once; freshness enforced via expiry checks. |
| Handler / dispatcher | `advisedLagDays` from state (:456-461); retained read `expiresAt = current+3` (:530); signal expiry 3 days after `dueAt` (`market-advice.ts:60`). |
| Engine mutation | Night delivery at `dueAt`; `adviceSaleDecision` checks freshness before applying (:299-313). |
| Scheduler / Night caller | `finance-system.ts:146`. |
| Persisted state / invariants | `deliveredSignals`, `adviceReads` persist. |
| Observation / alert | `alerts: adviceAlerts(...)` (:642); two distinct clocks returned. |
| Ledger / NAV settlement | Fee posts at request; a sale inside both windows can use the signal. |
| Exact source symbols | `info-advice.ts:69,456-461,530,642`; `market-advice.ts:60,299-313`. |

## Stage-specific reality

With lag 1 and `ADVICE_FRESHNESS_DAYS=3`, advice is usable only within three days; best practice is to request before a planned sale and act while fresh. The agent can see lag, fee and freshness, and a stale report is rejected via `adviceReadId`/`signalRef` (`STALE_ADVICE`). However, the retained-read clock and the delivered-signal clock are published without distinct labels (MA-03), so planning D+1..D+4 is left to inference.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Lag and freshness enforced | `info-advice.ts:456,530,291`; `market-advice.ts:60` | source-verified | full |
| Two clocks not distinctly labelled | tool data `:630-643` | source-verified | partial — MA-03 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | partial | full | full |

## Findings

- **MA-03 (Medium)** — Two freshness clocks published but not labelled distinctly.

## Stage verdict

Freshness is enforced but its two clocks need distinct disclosure.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
