# Stage 4 - Payment

`indemnityCentsFromPolicy` derives one amount from APH, coverage and harvest
price and the Night posts it once on day 365.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Amount authority | `indemnityCentsFromPolicy(state, policy)` | source-verified `src/farmbench/engine/insurance-engine.ts:383-411` |
| Formula | `indemnityCents(aph*coverage, actualBuPerAcre, price, insuredAcres)` | source-verified `insurance-engine.ts:373-381`, `:383-411` |
| Actual yield | harvested bushels / planted acres (harvest log + stands) | source-verified `insurance-engine.ts:386-400` |
| Price | policy harvest price else RMA harvest price | source-verified `insurance-engine.ts:401-408` |
| Night caller | `insuranceSettlementNight`, day 365 only | source-verified `finance/insurance-night.ts:131-140`, `finance-system.ts:176` |
| Once stamp | `settledYear`/`settledCents` before posting | source-verified `insurance-night.ts:147-154`, `:342-356` |
| Posting | cash debit / other_income credit through `applyEffects` | source-verified `insurance-night.ts:347-365` |
| NAV | cash rises; no insurance asset remains after settlement | source-verified `src/farmbench/engine/scoring.ts:1063-1068` |

## Trace

Day 365 Night -> per policy (skipping settled or off-year) -> planted-acre
reconciliation and fraud check (`insurance-night.ts:155-247`) -> cancelled
check (`:260-266`) -> `indemnityCentsFromPolicy` (`:268`) -> coverage-void
check (`:277-309`) -> readiness (`:310-316`) -> stamp and post
(`:342-365`).

## Gates

- Exposed: **pass** - Night settlement, not a public mutation.
- Reachable: **pass** - a policy with a filed claim.
- Executed: **pass** - one balanced posting per policy-year behind `settledYear`.
- Effective: **partial** - the amount is policy-derived, but the acre base is
  `policy.insuredAcres` (F1): prevented-planting acres are not removed, and the
  fraud branch (`:192-247`) treats a legitimate PP share above 5% as fraud.
- Observable: **pass** - indemnity notice, denial notices.
- Durable: **pass** - stamp survives the year boundary.

## Preventing double payment (source-verified)

`settledYear` blocks a second day-365 indemnity in the same year. It is the only
cross-path guard: `settleDuePreventedPlanting` neither reads nor writes it
(`insurance-engine.ts:681-827`), and the day-365 settlement runs before the
settlement sweeps that pay PP (`finance-system.ts:176` then `:195`), so one
Night can pay both for the same policy-year.
