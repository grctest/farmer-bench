# Stage 4 — Nightly life and deadlines (option position)

Verdict: **pass** — nightly mark, margin calls and expiry auto-settlement run in live systems; expiry is not surfaced as a named deadline. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `financialLifecyclesNight` has live caller | source-verified | `finance/lifecycle-night.ts:13,39`; `finance-system.ts` | pass |
| `optionNightMark`/margin call live at Night | source-verified | `market-system.ts:1448`; `options.ts#optionNightMark:314` | pass |
| `optionExpired` gates auto-settle | source-verified | `options.ts:411-420`; `financial-lifecycle.ts:80` | pass |
| Non-destructive expiry notice | source-verified | `financial-lifecycle.ts:133-140` | pass |
| Expiry in `namedDeadlines` | source-verified | `observe-alerts.ts:378` | **fail (F-09)** |

## Full trace

- **Public tool/action + schema:** none for the Night pass; `get_options` is the read path.
- **Registration/availability:** Night composer runs `financialLifecyclesNight` first.
- **Handler:** `advanceFinancialLifecycles`, `optionNightMark`, `optionMarginCallCents`.
- **Engine mutation:** mark values, margin calls, settled positions, notices.
- **Scheduler/Night:** `runTick` night phase each of 365 days.
- **Persisted state/invariants:** `markDay`, `markPriceCents`, `marginCents`; advanced-systems invariants.
- **Observation/alert:** `OPTION_AUTO_SETTLED` notice; no expiry deadline (F-09).
- **Ledger/NAV:** settlement/margin postings balanced.
- **Fix refs:** F-09.
