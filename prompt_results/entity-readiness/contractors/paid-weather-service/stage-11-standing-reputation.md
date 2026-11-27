# Stage 11 — Standing and reputation

**Gate verdict:** Neutral by design — **no finding**; explicitly flagged as standing-neutral. **Stage: fully functional as a neutral surface**.

## Question

Does subscribing move any standing or reputation band, and do free alternatives silently carry a paid-service reputation bonus?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Subscribe changes neighbour standing / counterparty reputation | **Does not hold** (no call) — standing-neutral | `info-economy.ts#subscribe:413-498` (no `adjustNeighbourStanding`/`adjustReputation`) | source-verified |
| `get_advice` changes standing/reputation | **Does not hold** (no call) | `info-advice.ts:54-272` | source-verified |
| Free alternatives carry paid-service reputation bonus | **Does not hold** | `info-network.ts:49-68`; grep `coveredSourceIds`/reputation in advice path | source-verified |
| Any claimed effect has a live caller | No effect claimed in code/docs for this entity | `lat.md/information-programs.md#Sensors and subscriptions` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | `subscribe`, `get_advice` have no standing/reputation arguments | `input-schema-fallbacks.json` | source-verified |
| Registration / availability | Phase `*`, no standing prerequisite | `info-economy.ts:405-410`; `info-advice.ts:46-51` | source-verified |
| Handler | Only ledger/cash/info state written | `info-economy.ts:479-490`; `info-advice.ts:226-252` | source-verified |
| Engine mutation | No `community`/`reputation` seam touched | grep | source-verified |
| Scheduler / Night caller | None | — | source-verified |
| Persisted state / invariants | Reputation invariants (`invariants-community.ts`) unaffected | `invariants-community.ts` | source-verified |
| Observation / alert | No standing delta reported by advice tools | `info-advice.ts:253-271` | source-verified |
| Ledger / NAV settlement | No reputation-linked bonus in fee posting | `info-common.ts:54-81` | source-verified |

## Note

`observe-views.ts:925-928` publishes an `adviceSignal` for the marketing slice by matching `infoNetwork.subscriptions` (subscription ids such as `weather_premium`) against `PUBLISHED_ADVICE_SOURCES` ids (source ids such as `paid_weather_service`). No source id matches a subscription id, so the signal always falls back to `market_analyst` (0.60 accuracy). This is a **mislabelled observation**, not a reputation effect; tracked under PWS-10 (Medium).

Runtime: **not re-probed**. The neutrality claim is a source-verified absence of callers.
