# Stage 6: Pricing and reputation

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, subscription tool. |
| Exported schema | No caller-set fee; `publishedCostCents`, `subscriptionWaiver` returned. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `advisedVisitCostCents` waives visit when `weather_premium` covers the source (:393-398); cash gate :409. |
| Engine mutation | Fee posts via `postLedgerEntry` when non-zero (:544-563). |
| Scheduler / Night caller | Subscription active over 365 days; no re-charge. |
| Persisted state / invariants | Ledger + subscription records persist. |
| Observation / alert | Fee, accuracy 0.82 / bias 0.01, free alternatives' 0.78 / 0.55 in profiles. |
| Ledger / NAV settlement | `scoreFarmRun` accounts for fee/subscription. |
| Exact source symbols | `info-network.ts:125-133,55-73`; `info-subscriptions.ts:46-58,164-175`. |

## Stage-specific reality

The 2,000¢ fee is fixed and caller-proof, but it is a **per-visit** charge distinct from the `weather_premium` subscription (18,000¢/365 days) that waives it (PW-03). Accuracy 0.82 / bias 0.01 and the free alternatives' 0.78 / 0.55 are fixed table values shaping quality; the fidelity chain is state-derived. No standing band can mint a free subscription or bypass the fee — standing is neutral in the advice path.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Per-visit fee vs separate subscription | `info-network.ts:129`; `info-subscriptions.ts:46-58,164-175` | source-verified | partial — PW-03 |
| Fee caller-proof | closed schema; `:620-622` | source-verified | full |
| Standing cannot bypass fee | no standing write in advice path | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **PW-03 (Medium)** — Per-visit fee vs separate subscription needs disclosure.

## Stage verdict

Pricing is caller-proof; the two paid instruments should be documented distinctly.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
