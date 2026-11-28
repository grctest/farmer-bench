# Stage 1 — Identity and catalog

## Claim under audit

Is `input_supplier` a real, persisted counterparty key (`COUNTERPARTY.inputSupplier`) rather than a hard-coded display name, and does it map to a catalog supplier?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#COUNTERPARTY.inputSupplier` | source-verified | `:41` — `inputSupplier: 'input_supplier'` |
| `reputation.ts#createReputationState` | source-verified | `:383-391` — pre-seeded with all counterparties |
| Input catalog | source-verified | catalog products carry per-product `supplier` rows; no id-level reputation key is derived from them (I-01) |
| `catalog/data/community/neighbours.json`, `landlords.json` | source-verified | no input-supplier NPC row |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Identity | none (reputation key) | n/a | `recordInputSupplierStanding` writes global record | purchase settlement | `state.reputation.counterparties.input_supplier` | generic counterparty slice | no NAV value | `reputation.ts#COUNTERPARTY`, `#createReputationState` | source-verified |

`DEFAULT_REPUTATION_SCORE=50` (`:71`); bands at `:96-103`; score clamped 0..100 at `:393-400`.

## Verdict

**Partially functional (source)** — the key is real but global. **I-01 (High)**. Runtime not re-probed.

## Regression scenarios

Positive: fresh state has `getReputationScore(state,'input_supplier')===50`. Negative: two catalog suppliers share one score; test must fail after I-01 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
