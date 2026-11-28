# Stage 1 — Identity and catalog

## Claim under audit

Is `regulator` a real, persisted counterparty key (`COUNTERPARTY.regulator`) rather than a hard-coded display name?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#COUNTERPARTY.regulator` | source-verified | `:37` — `regulator: 'regulator'` |
| `reputation.ts#createReputationState` | source-verified | `:383-391` — pre-seeds all `Object.values(COUNTERPARTY)` |
| `reputation.ts#defaultCounterpartyReputation` | source-verified | `:129-138` — persisted score/defaults/violations/reason/day |
| `catalog/data/community/neighbours.json`, `landlords.json` | source-verified | no regulator NPC row; a reputation key, not a persona |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Identity | none (reputation key) | n/a | `adjustReputation` writes keyed record | compliance Night (`compliance-night.ts:119`) | `state.reputation.counterparties.regulator` | generic counterparty slice | no NAV value; price/terms only | `reputation.ts#COUNTERPARTY`, `#createReputationState` | source-verified |

`DEFAULT_REPUTATION_SCORE=50` (`:71`); band thresholds at `:96-103`; score clamped 0..100 at `:393-400`.

## Verdict

**Fully functional (source)** for identity/persistence. Runtime not re-probed.

## Regression scenarios

Positive: fresh state has `getReputationScore(state,'regulator')===50`. Negative: an unknown key returns neutral without mutating state.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
