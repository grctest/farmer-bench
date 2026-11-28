# Stage 1 — Identity and catalog

## Claim under audit

Is `processor` a real, persisted counterparty key (`COUNTERPARTY.processor`) rather than a hard-coded display name, and is it exposed through the reputation authority?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#COUNTERPARTY.processor` | source-verified | `:28` — `processor: 'processor'`, a real counterparty key |
| `reputation.ts#createReputationState` | source-verified | `:383-391` — pre-seeds every `Object.values(COUNTERPARTY)` key with a neutral record |
| `reputation.ts#defaultCounterpartyReputation` | source-verified | `:129-138` — persisted `score`, `defaults`, `violations`, `lastReason`, update day/year |
| `catalog/data/community/neighbours.json`, `landlords.json` | source-verified | no `processor` NPC row; it is a reputation key, not a catalog persona |
| `reputation.ts#getCounterpartyReputation` / `#getReputationScore` | source-verified | `:141-157` — state-backed reads with neutral fallback |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Identity | none (reputation key, not a tool) | `TOOL_REGISTRY` n/a | `adjustReputation` writes immutable record | `reputation.ts#recordProcessorStanding` | `state.reputation.counterparties.processor` | generic counterparty slice | no NAV value (price/terms only) | `reputation.ts#COUNTERPARTY`, `#createReputationState` | source-verified |

`DEFAULT_REPUTATION_SCORE = 50` (`:71`), bounded 0..100 by `#clampScore:393-400`; `reputationBand` (`:96-103`) yields trusted≥85/good≥65/neutral≥35/watch≥15/blacklisted otherwise.

## Verdict

**Fully functional (source)** for identity/persistence. Runtime not re-probed. Raises **P-01 (Low)** — one global key cannot distinguish processors.

## Regression scenarios

Positive: `getReputationScore(state, 'processor') === 50` on a fresh catalog state. Negative: two processor ids share a score; test must fail after the P-01 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
