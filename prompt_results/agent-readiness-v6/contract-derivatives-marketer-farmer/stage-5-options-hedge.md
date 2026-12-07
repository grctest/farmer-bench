# Stage 5 — Options hedge

`open_option` / `settle_option` / `get_options` (`*`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `open_option` `src/farmbench/tools/registry/advanced-systems.ts:702`, `settle_option` `:883` |
| Reachable | Pass | source-verified | premium/margin cash gate (`:783-791`) |
| Executed | Pass | source-verified | `openOptionPosition` `src/farmbench/engine/options.ts:202-261`; `settleOptionPosition` `:392-444` |
| Effective | Pass | source-verified | engine mark: `marketPrice` (`advanced-systems.ts:931-934`); caller `underlyingPriceCents`/`exercise` ignored (`:930-939`) |
| Observable | Pass | source-verified | `ignoredArgs`, position mark fields (`options.ts:348-368`) |
| Settled/durable | Pass | source-verified | `status` check + `ALREADY_SETTLED` (`advanced-systems.ts:902-907`); `optionSettlementCashFlowCents` avoids double premium (`options.ts:473-498`) |
| Repeatable | Pass | source-verified | second settle returns `ALREADY_SETTLED` |
| Hedge constraint | **Fail** | source-verified | no physical-grain position check anywhere in `options.ts` or the registry |

## Trace

- Premium/margin: `optionPremiumCentsPerUnit` (`options.ts:137-162`),
  `optionMarginCents` (`:187-199`); posts `marketing`/`cash` and `margin`
  (`advanced-systems.ts:793-849`).
- Intrinsic/time value: `optionIntrinsicValueCents` (`:264-281`),
  `optionTimeValueCents` (`:284-317`).
- Exercise: registry derives `optionInTheMoney` (`:935`), never caller flags.
- Night: `markOptionsToMarket` `src/farmbench/engine/market-system.ts:1853`;
  `postOptionMarginCalls` `:1888`.
- Persisted state: `state.options.positions`.
- Ledger/NAV: premium, margin, settlement cash; margin liability in NAV.
- Source symbols: `src/farmbench/engine/options.ts#openOptionPosition`,
  `src/farmbench/engine/options.ts#settleOptionPosition`.

Stage verdict: **partially functional** — engine-marked and once-only, but the
"pure hedge" constraint is persona intent only (M1/V35-02).
